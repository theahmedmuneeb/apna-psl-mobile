import { Avatar, AvatarFallback, AvatarImage, AvatarTextFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { Page } from '@/components/ui/page';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { ScreenHeader } from '@/components/widgets/screen-header';
import { psl } from '@/lib/psl';
import { type SportmonksPlayer } from '@/types/sportmonks';
import { useLocalSearchParams } from 'expo-router';
import { Flag, Globe } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

const formatDate = (value?: string) => {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatStyle = (value?: string) => {
  if (!value) {
    return 'N/A';
  }

  return value
    .replace(/-/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-2">
      <Text className="text-muted-foreground text-sm">{label}</Text>
      <Text className="text-sm font-medium">{value}</Text>
    </View>
  );
}

export default function PlayerDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const playerId = Number(rawId);

  const [player, setPlayer] = useState<SportmonksPlayer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlayer = async () => {
    if (!Number.isFinite(playerId) || playerId <= 0) {
      setError('Unable to open this player profile.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await psl.playerById(playerId);
      setPlayer(response.data ?? null);
    } catch (err: unknown) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof (err as { message?: unknown }).message === 'string'
          ? (err as { message: string }).message
          : 'Could not load player details right now.';

      setError(message || 'Could not load player details right now.');
      setPlayer(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {

    void loadPlayer();
  }, [playerId]);

  const isOverseas = useMemo(() => {
    const country = player?.country?.name?.trim().toLowerCase();
    if (!country) {
      return false;
    }

    return country !== 'pakistan';
  }, [player?.country?.name]);

  const updatedAt = (player as { updated_at?: string } | null)?.updated_at;
  const headerTitle = player?.fullname?.trim() ? player.fullname : 'Player Stats';

  return (
    <Page edges={['top', 'bottom']} className="bg-background p-0">
      <ScreenHeader title={headerTitle} />

      <ScrollView
        className="flex-1 bg-background px-5"
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}
        scrollEventThrottle={16}
        alwaysBounceVertical={false}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
      >
        {loading ? (
          <View className="rounded-xl border border-border p-4">
            <View className="flex-row items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-full" />
              <View className="flex-1 gap-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </View>
            </View>
            <View className="mt-4 gap-2">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </View>
          </View>
        ) : null}

        {!loading && error ? (
          <View className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <Text className="text-sm font-medium text-destructive">Failed to load player</Text>
            <Text className="text-muted-foreground mt-1 text-sm">{error}</Text>
            <Pressable
              onPress={() => {
                void loadPlayer();
              }}
              className="mt-3 self-start rounded-md border border-border px-3 py-2"
            >
              <Text className="text-sm font-medium">Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !error && player ? (
          <View className="gap-3">
            <View className="rounded-xl border border-border bg-card p-4">
              <View className="flex-row items-center gap-4">
                <Avatar className="h-14 w-14" alt={player.fullname ?? 'Player'}>
                  <AvatarImage source={{ uri: player.image_path }} />
                  <AvatarFallback>
                    <AvatarTextFallback>{(player.fullname ?? 'PL').slice(0, 2).toUpperCase()}</AvatarTextFallback>
                  </AvatarFallback>
                </Avatar>
                <View className="flex-1">
                  <Text className="text-base font-semibold">{player.fullname ?? 'Unknown Player'}</Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Icon as={Flag} className="text-muted-foreground size-3.5" />
                    <Text className="text-muted-foreground text-sm">
                      {player.country?.name ?? 'Unknown Country'}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="mt-3 flex-row flex-wrap gap-2">
                {player.position?.name ? (
                  <Badge variant="secondary">
                    <Text>{player.position.name}</Text>
                  </Badge>
                ) : null}
                {isOverseas ? (
                  <Badge variant="secondary" className="gap-1">
                    <Icon as={Globe} className="size-3" />
                    <Text>OV</Text>
                  </Badge>
                ) : null}
              </View>
            </View>

            <View className="rounded-xl border border-border bg-card p-4">
              <Text className="text-sm font-semibold">Player Details</Text>
              <View className="mt-2 border-b border-border/60">
                <InfoRow label="First Name" value={player.firstname ?? 'N/A'} />
              </View>
              <View className="border-b border-border/60">
                <InfoRow label="Last Name" value={player.lastname ?? 'N/A'} />
              </View>
              <View className="border-b border-border/60">
                <InfoRow label="Date of Birth" value={formatDate(player.dateofbirth)} />
              </View>
              <View className="border-b border-border/60">
                <InfoRow
                  label="Gender"
                  value={player.gender ? player.gender.toUpperCase() : 'N/A'}
                />
              </View>
              <View className="border-b border-border/60">
                <InfoRow label="Batting Style" value={formatStyle(player.battingstyle)} />
              </View>
              <View className="border-b border-border/60">
                <InfoRow label="Bowling Style" value={formatStyle(player.bowlingstyle)} />
              </View>
              <InfoRow label="Updated" value={formatDate(updatedAt)} />

            </View>
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}
