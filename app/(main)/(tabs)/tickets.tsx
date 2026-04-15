import { MatchCard, MatchCardSkeleton } from '@/components/widgets/match-card';
import { Text } from '@/components/ui/text';
import { server } from '@/lib/server';
import { type SportmonksFixture } from '@/types/sportmonks';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  View,
  Image,
  Modal,
  Dimensions,
  Alert,
  StyleSheet,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {
  X,
  Ticket as TicketIcon,
  Info,
  Calendar,
  MapPin,
  Armchair,
  ShieldCheck,
  Scan,
  QrCode,
  ScanQrCode,
} from 'lucide-react-native';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { psl } from '@/lib/psl';
import { isFinishedStatus } from '@/lib/psl/status';

type TicketTab = 'Buy Tickets' | 'My Tickets';
type MyTicketFilter = 'All' | 'Upcoming' | 'Past';

const TABS: TicketTab[] = ['Buy Tickets', 'My Tickets'];
const FILTERS: MyTicketFilter[] = ['All', 'Upcoming', 'Past'];

export default function TicketsScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  const [activeTab, setActiveTab] = useState<TicketTab>('Buy Tickets');
  const [activeFilter, setActiveFilter] = useState<MyTicketFilter>('Upcoming');

  const [matches, setMatches] = useState<SportmonksFixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [errorTickets, setErrorTickets] = useState<string | null>(null);
  const [fetchedTickets, setFetchedTickets] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showVerifiedModal, setShowVerifiedModal] = useState(false);

  const [showScanner, setShowScanner] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scannedMatchStatus, setScannedMatchStatus] = useState<string | null>(null);

  const loadMatches = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await server.get('/matches');
      if (!response.success) throw new Error(response.message || 'Error fetching matches');

      const backendMatches = Array.isArray(response.data) ? response.data : [];
      const mappedFixtures: SportmonksFixture[] = backendMatches.map((m: any) => ({
        id: m.id as unknown as number,
        starting_at: m.startTime,
        status: new Date(m.startTime).getTime() > Date.now() ? 'NS' : 'Finished',
        localteam: {
          id: m.teamA?.id,
          name: m.teamA?.name,
          code: m.teamA?.shortName,
          image_path: m.teamA?.logoUrl,
        },
        visitorteam: {
          id: m.teamB?.id,
          name: m.teamB?.name,
          code: m.teamB?.shortName,
          image_path: m.teamB?.logoUrl,
        },
        venue: { id: m.stadium?.id, name: m.stadium?.name, city: m.stadium?.location },
        stadiumId: m.stadium?.id || m.stadiumId,
        availableTickets: m.availableTickets,
      }));

      setMatches(mappedFixtures);
    } catch (err: any) {
      setError(err?.message || 'Could not fetch matches right now.');
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMyTickets = async () => {
    try {
      setLoadingTickets(true);
      setErrorTickets(null);
      const response = await server.get('/tickets/my');
      if (!response.success) throw new Error(response.message || 'Error fetching your tickets');

      setMyTickets(Array.isArray(response.data) ? response.data : []);
      setFetchedTickets(true);
    } catch (err: any) {
      setErrorTickets(err?.message || 'Could not fetch your tickets.');
      setMyTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'Buy Tickets') {
        void loadMatches();
      } else if (activeTab === 'My Tickets') {
        void loadMyTickets();
      }
    }, [activeTab])
  );

  const upcomingMatches = useMemo(() => {
    return matches
      .filter((m) => m.status === 'NS')
      .sort((a, b) => {
        const timeA = a.starting_at ? new Date(a.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
        const timeB = b.starting_at ? new Date(b.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
        return timeA - timeB;
      });
  }, [matches]);

  const filteredTickets = useMemo(() => {
    if (activeFilter === 'All') return myTickets;
    const now = new Date().getTime();
    if (activeFilter === 'Upcoming') {
      return myTickets.filter((t) => new Date(t.match?.startTime).getTime() > now);
    }
    if (activeFilter === 'Past') {
      return myTickets.filter((t) => new Date(t.match?.startTime).getTime() <= now);
    }
    return myTickets;
  }, [myTickets, activeFilter]);

  const skeletonCards = Array.from({ length: 5 }, (_, index) => `skeleton-${index}`);

  const handleScan = async ({ data }: { data: string }) => {
    if (scanning) return;
    setScanning(true);
    try {
      let ticketData;
      try {
        ticketData = JSON.parse(data) as { id?: string; matchId?: string; seatId?: string };
      } catch (e) {
        throw new Error('Invalid ticket QR code.');
      }

      if (!ticketData?.id) throw new Error('Unrecognized ticket QR code.');

      const response = await server.get<any>(`/tickets/${ticketData.id}`);
      if (response.success && response.data) {
        const ticket = response.data;
        // Verify it matches the QR content
        if (ticket.matchId === ticketData.matchId && ticket.seatId === ticketData.seatId) {
          // Get live match status from Sportmonks
          try {
            const fixtureId = Number(ticketData.matchId);
            const fixtureRes = await psl.fixtureById(fixtureId);
            setScannedMatchStatus(fixtureRes.data?.status || null);
          } catch (e) {
            console.warn('Failed to fetch match status for scanner:', e);
            setScannedMatchStatus(null);
          }

          setShowScanner(false);
          setSelectedTicket(ticket);
          setShowVerifiedModal(true);
        } else {
          throw new Error('Ticket data mismatch');
        }
      } else {
        throw new Error('Ticket not found in system');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Invalid or fake ticket');
    } finally {
      setTimeout(() => setScanning(false), 2000);
    }
  };

  const startScanning = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert('Permission Denied', 'Camera permission is required to scan tickets.');
        return;
      }
    }
    setShowScanner(true);
  };

  return (
    <View className="bg-background flex-1">
      <ScrollView className="bg-background flex-1" contentContainerClassName="px-5 pb-10 pt-6">
        <View className="mb-5">
          <View className="flex-row items-center justify-between">
            <Text variant="h3">Tickets</Text>
            <Button variant="outline" size="icon" onPress={startScanning}>
              <Icon as={ScanQrCode} className="text-foreground size-5" />
            </Button>
          </View>
          <Text className="text-muted-foreground mt-2 text-sm">
            Purchase tickets for upcoming matches, or view your digital passes.
          </Text>
        </View>

        <View className="mb-4 flex-row gap-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                className={`rounded-full border px-4 py-2 ${
                  isActive ? 'border-primary bg-primary' : 'border-border bg-card'
                }`}>
                <Text
                  className={`text-sm font-medium ${isActive ? 'text-primary-foreground' : ''}`}>
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'Buy Tickets' ? (
          <View>
            {loading ? (
              <View className="gap-3">
                {skeletonCards.map((key) => (
                  <MatchCardSkeleton key={key} />
                ))}
              </View>
            ) : null}

            {!loading && error ? (
              <View className="border-destructive/30 bg-destructive/5 rounded-xl border p-4">
                <Text className="text-destructive text-sm font-medium">Failed to load matches</Text>
                <Text className="text-muted-foreground mt-1 text-sm">{error}</Text>
                <Pressable
                  onPress={() => void loadMatches()}
                  className="border-border mt-3 self-start rounded-md border px-3 py-2">
                  <Text className="text-sm font-medium">Try again</Text>
                </Pressable>
              </View>
            ) : null}

            {!loading && !error && upcomingMatches.length === 0 ? (
              <View className="border-border rounded-xl border p-4">
                <Text className="text-sm font-medium">No matches available</Text>
                <Text className="text-muted-foreground mt-1 text-sm">
                  There are no upcoming matches available for ticketing.
                </Text>
              </View>
            ) : null}

            {!loading && !error && upcomingMatches.length > 0 ? (
              <View className="gap-3">
                {upcomingMatches.map((fixture: any) => (
                  <View key={fixture.id} className="relative mb-4">
                    <MatchCard
                      fixture={fixture}
                      ticketQuantity={fixture.availableTickets}
                      onPress={(selectedFixture: any) => {
                        router.push({
                          pathname: '/(main)/ticketing/enclosures' as any,
                          params: {
                            matchId: String(selectedFixture.id),
                            stadiumId: String(selectedFixture.stadiumId),
                          },
                        });
                      }}
                    />
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <View>
            <View className="mb-6 flex-row gap-2">
              {FILTERS.map((filter) => {
                const isActive = activeFilter === filter;
                return (
                  <Pressable
                    key={filter}
                    onPress={() => setActiveFilter(filter)}
                    className={`rounded-xl border px-3 py-1.5 ${
                      isActive ? 'border-primary/30 bg-primary/10' : 'border-border bg-transparent'
                    }`}>
                    <Text
                      className={`font-sans-bold text-xs ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                      {filter}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {loadingTickets ? (
              <View className="gap-3">
                {skeletonCards.map((key) => (
                  <MatchCardSkeleton key={key} />
                ))}
              </View>
            ) : null}

            {!loadingTickets && errorTickets ? (
              <View className="border-destructive/30 bg-destructive/5 rounded-xl border p-4">
                <Text className="text-destructive text-sm font-medium">Failed to load tickets</Text>
                <Text className="text-muted-foreground mt-1 text-sm">{errorTickets}</Text>
                <Pressable
                  onPress={() => void loadMyTickets()}
                  className="border-border mt-3 self-start rounded-md border px-3 py-2">
                  <Text className="text-sm font-medium">Try again</Text>
                </Pressable>
              </View>
            ) : null}

            {!loadingTickets && !errorTickets && filteredTickets.length === 0 ? (
              <View className="border-border rounded-xl border p-4">
                <Text className="text-sm font-medium">No tickets found</Text>
                <Text className="text-muted-foreground mt-1 text-sm">
                  You don't have any {activeFilter.toLowerCase()} tickets.
                </Text>
              </View>
            ) : null}

            {!loadingTickets && !errorTickets && filteredTickets.length > 0 ? (
              <View className="gap-4">
                {filteredTickets.map((ticket) => (
                  <View
                    key={ticket.id}
                    className="border-border bg-card overflow-hidden rounded-2xl border">
                    <View className="bg-primary/5 border-border flex-row items-center justify-between border-b border-dashed p-4">
                      <View>
                        <Text className="font-sans-bold text-lg">
                          {ticket.teamA?.shortName} vs {ticket.teamB?.shortName}
                        </Text>
                        <Text className="text-muted-foreground mt-1 text-xs">
                          {new Date(ticket.match?.startTime).toLocaleDateString('en-US', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row justify-between p-4">
                      <View>
                        <Text className="text-muted-foreground text-xs">Stadium</Text>
                        <Text className="text-sm font-semibold">{ticket.stadium?.name}</Text>

                        <Text className="text-muted-foreground mt-3 text-xs">Enclosure</Text>
                        <Text className="text-sm font-semibold">
                          {ticket.enclosure?.name || ticket.enclosureCategory?.name || 'General'}
                        </Text>
                      </View>

                      <View className="items-end text-right">
                        <Text className="text-muted-foreground text-xs">Row</Text>
                        <Text className="text-primary font-sans-bold text-base">
                          {ticket.seat?.rowLabel || '-'}
                        </Text>

                        <Text className="text-muted-foreground mt-2 text-xs">Seat</Text>
                        <Text className="text-primary text-2xl font-black">
                          {ticket.seat?.seatNumber || '-'}
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      onPress={() => {
                        setSelectedTicket(ticket);
                        setShowQrModal(true);
                      }}
                      className="bg-primary/5 active:bg-primary/10 border-border items-center border-t py-3">
                      <Text className="text-primary font-sans-bold text-sm">
                        Tap to View Ticket & QR
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showQrModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowQrModal(false)}>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-background rounded-t-[40px] px-6 pt-8 pb-12">
            <View className="mb-6 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="bg-primary/10 rounded-xl p-2">
                  <Icon as={TicketIcon} className="text-primary size-5" />
                </View>
                <Text className="text-xl font-black">Ticket Verification</Text>
              </View>
              <Pressable
                onPress={() => setShowQrModal(false)}
                className="bg-muted rounded-full p-2">
                <Icon as={X} className="text-muted-foreground size-5" />
              </Pressable>
            </View>

            {selectedTicket && (
              <View>
                <View className="mb-8 items-center">
                  <View className="border-border rounded-3xl border bg-white p-6 shadow-xl shadow-black/10">
                    <QRCode
                      value={JSON.stringify({
                        id: selectedTicket.id,
                        nftTokenId: selectedTicket.nftTokenId,
                        matchId: selectedTicket.matchId,
                        seatId: selectedTicket.seatId,
                      })}
                      size={180}
                      color="black"
                      backgroundColor="white"
                    />
                  </View>
                  <Text className="text-muted-foreground font-sans-bold mt-4 text-xs tracking-widest uppercase">
                    SCAN FOR ENTRY VERIFICATION
                  </Text>
                </View>

                <ScrollView className="max-h-[350px]">
                  <View className="bg-card border-border mb-6 overflow-hidden rounded-[32px] border">
                    <View className="bg-primary/5 border-border border-b border-dashed p-5">
                      <Text className="text-muted-foreground font-sans-bold mb-1 text-[10px] tracking-widest uppercase">
                        Match Event
                      </Text>
                      <Text className="font-sans-bold text-xl">
                        {selectedTicket.teamA?.shortName} vs {selectedTicket.teamB?.shortName}
                      </Text>
                      <Text className="text-muted-foreground mt-1 text-sm">
                        {new Date(selectedTicket.match?.startTime).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>

                    <View className="gap-5 p-5">
                      <View>
                        <Text className="text-muted-foreground font-sans-bold mb-2 text-[10px] tracking-widest uppercase">
                          Enclosure
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <View className="bg-primary/10 rounded-xl p-2">
                            <Icon as={MapPin} className="text-primary size-4" />
                          </View>
                          <Text className="font-sans-bold text-lg">
                            {selectedTicket.enclosure?.name ||
                              selectedTicket.enclosureCategory?.name ||
                              'General'}
                          </Text>
                        </View>
                      </View>

                      <View>
                        <Text className="text-muted-foreground font-sans-bold mb-2 text-[10px] tracking-widest uppercase">
                          Seats / Row
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <View className="bg-primary/10 rounded-xl p-2">
                            <Icon as={Armchair} className="text-primary size-4" />
                          </View>
                          <Text className="font-sans-bold text-lg">
                            Row {selectedTicket.seat?.rowLabel || '-'} • Seat{' '}
                            {selectedTicket.seat?.seatNumber || '-'}
                          </Text>
                        </View>
                      </View>

                      <View>
                        <Text className="text-muted-foreground font-sans-bold mb-2 text-[10px] tracking-widest uppercase">
                          NFT Verification
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <View className="rounded-xl bg-emerald-500/10 p-2">
                            <Icon as={ShieldCheck} className="size-4 text-emerald-500" />
                          </View>
                          <View className="rounded-full bg-emerald-500/10 px-3 py-1">
                            <Text className="text-xs font-black text-emerald-600 uppercase">
                              #{selectedTicket.nftTokenId || 'PENDING'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View className="bg-primary/5 border-primary/20 flex-row gap-3 rounded-2xl border p-4">
                    <Icon as={Info} className="text-primary mt-0.5 size-4" />
                    <Text className="text-primary/80 text-xs leading-5 font-medium">
                      Use this QR code at the stadium entry gate for verification. This ticket is
                      secured on the blockchain.
                    </Text>
                  </View>
                </ScrollView>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showVerifiedModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowVerifiedModal(false)}>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-background rounded-t-[40px] px-6 pt-8 pb-12">
            <View className="mb-6 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View
                  className={`rounded-xl p-2 ${
                    isFinishedStatus(scannedMatchStatus) ? 'bg-destructive/10' : 'bg-emerald-500/10'
                  }`}>
                  <Icon
                    as={ShieldCheck}
                    className={`size-5 ${
                      isFinishedStatus(scannedMatchStatus) ? 'text-destructive' : 'text-emerald-500'
                    }`}
                  />
                </View>
                <View>
                  <Text className="text-xl font-black">
                    {isFinishedStatus(scannedMatchStatus) ? 'Expired Entry' : 'Entry Verified'}
                  </Text>
                  {isFinishedStatus(scannedMatchStatus) && (
                    <Text className="text-destructive font-sans-bold -mt-1 text-[10px] tracking-widest uppercase">
                      Match Finished
                    </Text>
                  )}
                </View>
              </View>
              <Pressable
                onPress={() => setShowVerifiedModal(false)}
                className="bg-muted rounded-full p-2">
                <Icon as={X} className="text-muted-foreground size-5" />
              </Pressable>
            </View>

            {selectedTicket && (
              <View>
                <ScrollView className="max-h-[500px]">
                  <View className="bg-card border-border mb-6 overflow-hidden rounded-[32px] border">
                    <View className="bg-primary/5 border-border border-b border-dashed p-5">
                      <Text className="text-muted-foreground font-sans-bold mb-1 text-[10px] tracking-widest uppercase">
                        Match Event
                      </Text>
                      <Text className="font-sans-bold text-xl">
                        {selectedTicket.teamA?.shortName} vs {selectedTicket.teamB?.shortName}
                      </Text>
                      <Text className="text-muted-foreground mt-1 text-sm">
                        {new Date(selectedTicket.match?.startTime).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>

                    <View className="gap-5 p-5">
                      <View>
                        <Text className="text-muted-foreground font-sans-bold mb-2 text-[10px] tracking-widest uppercase">
                          Enclosure
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <View className="bg-primary/10 rounded-xl p-2">
                            <Icon as={MapPin} className="text-primary size-4" />
                          </View>
                          <Text className="font-sans-bold text-lg">
                            {selectedTicket.enclosure?.name ||
                              selectedTicket.enclosureCategory?.name ||
                              'General'}
                          </Text>
                        </View>
                      </View>

                      <View>
                        <Text className="text-muted-foreground font-sans-bold mb-2 text-[10px] tracking-widest uppercase">
                          Seats / Row
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <View className="bg-primary/10 rounded-xl p-2">
                            <Icon as={Armchair} className="text-primary size-4" />
                          </View>
                          <Text className="font-sans-bold text-lg">
                            Row {selectedTicket.seat?.rowLabel || '-'} • Seat{' '}
                            {selectedTicket.seat?.seatNumber || '-'}
                          </Text>
                        </View>
                      </View>

                      <View>
                        <Text className="text-muted-foreground font-sans-bold mb-2 text-[10px] tracking-widest uppercase">
                          NFT Verification
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <View className="rounded-xl bg-emerald-500/10 p-2">
                            <Icon as={ShieldCheck} className="size-4 text-emerald-500" />
                          </View>
                          <View className="rounded-full bg-emerald-500/10 px-3 py-1">
                            <Text className="text-xs font-black text-emerald-600 uppercase">
                              #{selectedTicket.nftTokenId || 'PENDING'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  {isFinishedStatus(scannedMatchStatus) && (
                    <View className="bg-destructive/10 border-destructive/20 flex-row gap-3 rounded-2xl border p-4">
                      <Icon as={Info} className="text-destructive mt-0.5 size-4" />
                      <Text className="text-destructive/80 text-xs leading-5 font-medium">
                        Verification Caution: This match has already finished. While the ticket is
                        authentic, the event is no longer active.
                      </Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showScanner}
        animationType="fade"
        onRequestClose={() => setShowScanner(false)}>
        <View className="flex-1 bg-black pt-12">
          <CameraView
            style={StyleSheet.absoluteFillObject}
            onBarcodeScanned={handleScan}
            barcodeScannerSettings={{
              barcodeTypes: ['qr'],
            }}>
            <View className="flex-1 items-center justify-center">
              <View className="border-primary/50 h-64 w-64 rounded-3xl border-2" />
              <View className="absolute top-12 right-6 left-6 flex-row items-center justify-between">
                <Pressable
                  onPress={() => setShowScanner(false)}
                  className="rounded-full bg-black/40 p-3">
                  <Icon as={X} className="size-6 text-white" />
                </Pressable>
                <Text className="font-sans-bold text-lg text-white">Scan Ticket</Text>
                <View className="w-12" />
              </View>
              <View className="absolute bottom-20 items-center px-10">
                <Text className="text-center text-sm font-medium text-white">
                  Center the ticket QR code within the frame to verify authenticity.
                </Text>
              </View>
            </View>
          </CameraView>
        </View>
      </Modal>
    </View>
  );
}
