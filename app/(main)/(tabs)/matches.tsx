import { MatchCard, MatchCardSkeleton } from '@/components/widgets/match-card';
import { Text } from '@/components/ui/text';
import { psl } from '@/lib/psl';
import { server } from '@/lib/server';
import { isFinishedStatus, isUpcomingStatus } from '@/lib/psl/status';
import { type SportmonksFixture } from '@/types/sportmonks';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

type MatchTab = 'Upcoming' | 'Finished' | 'All';

const TABS: MatchTab[] = ['Upcoming', 'Finished', 'All'];

export default function MatchesScreen() {
  const router = useRouter();
  const [matches, setMatches] = useState<SportmonksFixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MatchTab>('Upcoming');

  const loadMatches = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await psl.fixtures();
      setMatches(response.data ?? []);
    } catch (err: unknown) {
      const message =
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof (err as { message?: unknown }).message === 'string'
          ? (err as { message: string }).message
          : 'Could not fetch matches right now.';

      setError(message);
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMatches();
  }, []);

  const sortedMatches = useMemo(() => {
    return [...matches].sort((a, b) => {
      const timeA = a.starting_at ? new Date(a.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
      const timeB = b.starting_at ? new Date(b.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
      return timeA - timeB;
    });
  }, [matches]);

  const filteredMatches = useMemo(() => {
    if (activeTab === 'Upcoming') {
      return sortedMatches.filter((fixture) => isUpcomingStatus(fixture.status));
    }

    if (activeTab === 'Finished') {
      return sortedMatches.filter((fixture) => isFinishedStatus(fixture.status)).reverse();
    }

    return sortedMatches;
  }, [activeTab, sortedMatches]);

  const skeletonCards = Array.from({ length: 5 }, (_, index) => `skeleton-${index}`);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-10 pt-6">
      <View className="mb-5">
        <Text variant="h3">Matches</Text>
        <Text className="text-muted-foreground mt-1 text-sm">Upcoming and recent PSL fixtures.</Text>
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
              }`}
            >
              <Text className={`text-sm font-medium ${isActive ? 'text-primary-foreground' : ''}`}>
                {tab}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View className="gap-3">
          {skeletonCards.map((key) => (
            <MatchCardSkeleton key={key} />
          ))}
        </View>
      ) : null}

      {!loading && error ? (
        <View className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <Text className="text-sm font-medium text-destructive">Failed to load matches</Text>
          <Text className="text-muted-foreground mt-1 text-sm">{error}</Text>
          <Pressable
            onPress={() => {
              void loadMatches();
            }}
            className="mt-3 self-start rounded-md border border-border px-3 py-2"
          >
            <Text className="text-sm font-medium">Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {!loading && !error && filteredMatches.length === 0 ? (
        <View className="rounded-xl border border-border p-4">
          <Text className="text-sm font-medium">No matches found</Text>
          <Text className="text-muted-foreground mt-1 text-sm">
            No fixtures available for the selected tab.
          </Text>
        </View>
      ) : null}

      {!loading && !error && filteredMatches.length > 0 ? (
        <View className="gap-3">
          {filteredMatches.map((fixture) => (
            <MatchCard
              key={fixture.id}
              fixture={fixture}
              onPress={(selectedFixture) => {
                router.push({
                  pathname: '/(main)/match/[id]',
                  params: { id: String(selectedFixture.id) },
                });
              }}
            />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}
