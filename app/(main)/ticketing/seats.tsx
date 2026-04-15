import { Page } from '@/components/ui/page';
import { ScreenHeader } from '@/components/widgets/screen-header';
import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
import { server } from '@/lib/server';
import { encodeMintTicket, TICKET_CONTRACT_ADDRESS } from '@/lib/contracts/ticketContract';
import { connectWalletConnectSession, getSignClient } from '@/lib/wallet/walletconnect';
import { sendTransaction } from '@/lib/wallet/sendTransaction';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { ScrollView, View, Pressable, Alert, ActivityIndicator } from 'react-native';
import { toBeHex } from 'ethers';
import { Info } from 'lucide-react-native';
import { Icon } from '@/components/ui/icon';
import { Spinner } from '@/components/ui/spinner';

type MintStep = 'idle' | 'connecting' | 'signing' | 'minting' | 'confirming' | 'done' | 'error';

const STEP_LABELS: Record<MintStep, string> = {
  idle: 'Mint Ticket',
  connecting: 'Connecting...',
  signing: 'Authorizing…',
  minting: 'Confirm in Wallet…',
  confirming: 'Confirming…',
  done: 'Done!',
  error: 'Retry',
};

export default function SeatsScreen() {
  const router = useRouter();
  const { matchId, enclosureId, enclosureCategoryId, enclosureName } = useLocalSearchParams<{ matchId: string; enclosureId: string; enclosureCategoryId: string; enclosureName: string }>();
  
  const [seats, setSeats] = useState<any[]>([]);
  const [bookedSeatIds, setBookedSeatIds] = useState<Set<string>>(new Set());
  const [selectedSeats, setSelectedSeats] = useState<any[]>([]);
  const [pricings, setPricings] = useState<any[]>([]);
  const [match, setMatch] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mintStep, setMintStep] = useState<MintStep>('idle');
  const [mintError, setMintError] = useState<string | null>(null);

  // Persist wallet session across re-renders
  const walletRef = useRef<{ address: string; topic: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        if (!matchId || !enclosureId) return;
        try {
          setLoading(true);
          setError(null);

          const [seatsRes, ticketsRes, pricingRes, matchRes] = await Promise.all([
            server.get(`/seats?enclosureId=${enclosureId}`),
            server.get(`/tickets?matchId=${matchId}`),
            server.get(`/pricing?matchId=${matchId}`),
            server.get(`/matches/${matchId}`),
          ]);

          if (!seatsRes.success) throw new Error('Error fetching seats');
          if (!pricingRes.success) throw new Error('Error fetching pricing');
          if (!matchRes.success) throw new Error('Error fetching match details');

          const seatData = Array.isArray(seatsRes.data) ? seatsRes.data : [];
          setSeats(seatData);
          setMatch(matchRes.data);

          const ticketData = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
          const booked = new Set<string>();
          ticketData.forEach((t: any) => {
            if (t.seat && t.seat.id) {
              booked.add(String(t.seat.id));
            } else if (t.seatId) {
              booked.add(String(t.seatId));
            }
          });
          setBookedSeatIds(booked);

          const allPricing = Array.isArray(pricingRes.data) ? pricingRes.data : [];
          const enclosurePricing = allPricing.filter(
            (p: any) => p.enclosureCategoryId === enclosureCategoryId
          );
          setPricings(enclosurePricing);
        } catch (err: any) {
          setError(err.message || 'Failed to fetch seats');
        } finally {
          setLoading(false);
        }
      }

      void loadData();
    }, [matchId, enclosureId, enclosureCategoryId])
  );

  const rows = useMemo(() => {
    const grouped = new Map<string, any[]>();
    seats.forEach((seat) => {
      const row = seat.rowLabel || 'A';
      if (!grouped.has(row)) grouped.set(row, []);
      grouped.get(row)!.push(seat);
    });

    Array.from(grouped.keys()).forEach((key) => {
      grouped.get(key)!.sort((a, b) => {
        const numA = parseInt(String(a.seatNumber)) || 0;
        const numB = parseInt(String(b.seatNumber)) || 0;
        return numA - numB;
      });
    });

    return Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [seats]);

  const toggleSeat = (seat: any) => {
    if (mintStep !== 'idle' && mintStep !== 'error') return;

    const isSelected = selectedSeats.some((s) => s.id === seat.id);
    if (isSelected) {
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
    } else {
      if (selectedSeats.length >= 5) {
        Alert.alert('Limit Reached', 'You can only purchase up to 5 tickets at a time.');
        return;
      }
      setSelectedSeats((prev) => [...prev, seat]);
    }
  };

  const totals = useMemo(() => {
    return pricings.map((p) => ({
      currency: p.currency,
      total: parseFloat(p.price) * selectedSeats.length,
    }));
  }, [pricings, selectedSeats]);

  // ─── NFT Minting Flow ───────────────────────────────────────

  const handleMint = async () => {
    if (selectedSeats.length === 0 || (mintStep !== 'idle' && mintStep !== 'error')) return;

    if (!TICKET_CONTRACT_ADDRESS) {
      Alert.alert('Configuration Error', 'Ticket contract address is not configured.');
      return;
    }

    try {
      setMintError(null);

      // Step 1: Connect wallet if needed
      if (!walletRef.current) {
        setMintStep('connecting');
        const wallet = await connectWalletConnectSession();
        walletRef.current = { address: wallet.address, topic: wallet.topic };
      }

      const { address: userAddress, topic } = walletRef.current!;
      const signClient = await getSignClient();

      // Process each selected seat sequentially
      for (const seat of selectedSeats) {
        // Step 2: Request backend authorization
        setMintStep('signing');
        const signRes = await server.post<{
          matchId: string;
          seatId: string;
          price: string;
          deadline: string;
          signature: string;
        }>('/tickets/sign', {
          userAddress,
          matchId,
          seatId: seat.id,
        });

        if (!signRes.success || !signRes.data) {
          throw new Error(signRes.message || 'Failed to get mint authorization');
        }

        const { matchId: signedMatchId, seatId: signedSeatId, price, deadline, signature } = signRes.data;

        // Step 3: Encode contract call data
        const callData = encodeMintTicket({
          matchId: signedMatchId,
          seatId: signedSeatId,
          price,
          deadline,
          signature,
        });

        // Step 4: Send transaction via wallet
        setMintStep('minting');
        const txHash = await sendTransaction({
          signClient,
          topic,
          from: userAddress,
          to: TICKET_CONTRACT_ADDRESS,
          data: callData,
          value: toBeHex(price),
        });

        // Step 5: Confirm with backend
        setMintStep('confirming');
        const confirmRes = await server.post('/tickets/confirm', { txHash });

        if (!confirmRes.success) {
          console.warn('Backend confirmation failed for tx:', txHash, confirmRes.message);
        }

        // Mark seat as booked locally
        setBookedSeatIds((prev) => new Set(prev).add(String(seat.id)));
      }

      // Step 6: Success
      setMintStep('done');
      setSelectedSeats([]);

      router.push({
        pathname: '/(main)/ticketing/success',
        params: {
          matchName: `${match?.teamA?.shortName || match?.teamA?.name} vs ${match?.teamB?.shortName || match?.teamB?.name}`,
          enclosureName: enclosureName || 'Enclosure',
          seats: selectedSeats.map(s => `${s.rowLabel}${s.seatNumber}`).join(','),
          date: new Date(match?.startTime).toLocaleDateString('en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        }
      });
    } catch (err: any) {
      setMintStep('error');
      const message = err?.message || 'Minting failed. Please try again.';
      setMintError(message);

      // If wallet was rejected / disconnected, clear the ref so next attempt reconnects
      if (/cancel|reject|denied|disapprov/i.test(message)) {
        walletRef.current = null;
      }

      router.push({
        pathname: '/(main)/ticketing/error',
        params: { message }
      });
    }
  };

  const isMinting = mintStep !== 'idle' && mintStep !== 'error' && mintStep !== 'done';

  return (
    <Page edges={['top', 'bottom']} className="bg-background p-0">
      <ScreenHeader title="Select Seats" />

      <ScrollView className="flex-1 px-5 pt-6 pb-20">
        {loading ? (
          <View className="gap-4">
            <Skeleton className="h-[300px] w-full rounded-xl" />
          </View>
        ) : null}

        {!loading && error ? (
          <View className="border-destructive/30 bg-destructive/5 mt-2 rounded-xl border p-4">
            <Text className="text-destructive text-sm font-medium">{error}</Text>
            <Pressable
              onPress={() => router.back()}
              className="border-border mt-3 self-start rounded border px-3 py-2">
              <Text className="text-sm">Go Back</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !error && seats.length === 0 ? (
          <View className="border-border mt-2 rounded-xl border p-4">
            <Text className="text-sm font-medium">No seats available</Text>
            <Text className="text-muted-foreground mt-1 text-sm">
              There are no physical seats configured for this enclosure yet.
            </Text>
          </View>
        ) : null}

        {!loading && !error && rows.length > 0 ? (
          <View className="pb-24">
            <View className="mb-6 items-center">
              <View className="bg-muted mb-6 h-8 w-full items-center justify-center rounded-full">
                <Text className="text-muted-foreground text-xs font-semibold tracking-widest">
                  PITCH
                </Text>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="w-full">
              <View className="flex-col pr-8">
                {rows.map(([rowLabel, rowSeats]) => (
                  <View key={`row-${rowLabel}`} className="mb-4 flex-row items-center">
                    <Text className="text-muted-foreground mr-3 w-8 text-center font-sans-bold">
                      {rowLabel}
                    </Text>
                    <View className="flex-row items-center gap-3">
                      {rowSeats.map((seat) => {
                        const isBooked = bookedSeatIds.has(String(seat.id));
                        const isSelected = selectedSeats.some((s) => s.id === seat.id);

                        let seatClasses = 'w-9 h-9 rounded border items-center justify-center';
                        let textClasses = 'text-xs font-semibold';

                        if (isBooked) {
                          seatClasses += ' bg-muted border-border opacity-50';
                          textClasses += ' text-muted-foreground';
                        } else if (isSelected) {
                          seatClasses += ' bg-primary border-primary';
                          textClasses += ' text-primary-foreground';
                        } else {
                          seatClasses += ' bg-card border-border active:bg-accent';
                          textClasses += ' text-foreground';
                        }

                        return (
                          <Pressable
                            key={seat.id}
                            disabled={isBooked || isMinting}
                            onPress={() => toggleSeat(seat)}
                            className={seatClasses}>
                            <Text className={textClasses}>{seat.seatNumber}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>

            <View className="mt-6 flex-row justify-between px-4">
              <View className="flex-row items-center">
                <View className="border-border bg-card mr-2 h-4 w-4 rounded border" />
                <Text className="text-muted-foreground text-xs">Available</Text>
              </View>
              <View className="flex-row items-center">
                <View className="bg-primary border-primary mr-2 h-4 w-4 rounded border" />
                <Text className="text-muted-foreground text-xs">Selected</Text>
              </View>
              <View className="flex-row items-center">
                <View className="bg-muted border-border/50 mr-2 h-4 w-4 rounded border opacity-50" />
                <Text className="text-muted-foreground text-xs">Booked</Text>
              </View>
            </View>

            <View className="mt-8 px-4 pb-8">
              <View className="bg-primary/5 flex-row items-start gap-3 rounded-xl border border-primary/20 p-4">
                <Icon as={Info} className="mt-0.5 size-5 text-primary" />
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-primary/80">Token Support</Text>
                  <Text className="mt-1 text-xs leading-5 text-primary/70">
                    The PSL token can currently not be used to purchase tickets. Please use other supported currencies instead.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Action Bar */}
      {!loading && !error && seats.length > 0 && selectedSeats.length > 0 ? (
        <View className="border-border bg-card shadow-t absolute bottom-0 left-0 right-0 flex-row items-center justify-between border-t px-5 py-4">
          <View className="flex-1 mr-4">
            {isMinting ? (
              <View className="flex-row items-center gap-2">
                <Spinner className='size-4' />
              </View>
            ) : (
              <>
                <View className="flex-row flex-wrap gap-x-3 gap-y-1">
                  {totals.map((t) => (
                    <View key={t.currency} className="flex-row items-baseline gap-1">
                       <Text className="text-lg font-black text-primary">
                        {t.total % 1 === 0 ? t.total : t.total.toFixed(2)}
                      </Text>
                      <Text className="text-[10px] font-sans-bold text-primary/70 uppercase">
                        {t.currency}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text className="text-muted-foreground mt-0.5 text-[11px] font-medium" numberOfLines={1}>
                  {selectedSeats.length} {selectedSeats.length > 1 ? 'seats' : 'seat'}:{' '}
                  {selectedSeats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(', ')}
                </Text>
              </>
            )}
          </View>

          <Pressable
            onPress={handleMint}
            disabled={isMinting}
            className={`rounded-full px-8 py-3.5 ${isMinting ? 'bg-primary/50' : 'bg-primary shadow-lg shadow-primary/20'}`}>
            <Text className="text-primary-foreground text-base font-sans-bold">
              {STEP_LABELS[mintStep]}
            </Text>
          </Pressable>
        </View>
      ) : null}

    </Page>
  );
}
