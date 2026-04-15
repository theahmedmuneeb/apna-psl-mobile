import { QuickActionsWidget } from '@/components/widgets/quick-actions-widget';
import { TopCarouselWidget, type CarouselSlide } from '@/components/widgets/top-carousel-widget';
import { UpcomingMatchesWidget } from '@/components/widgets/upcoming-matches-widget';
import { psl } from '@/lib/psl';
import { isLiveStatus, isUpcomingStatus } from '@/lib/psl/status';
import { getStories } from '@/lib/server/story/get-stories';
import { type Story } from '@/types/server';
import { type SportmonksFixture } from '@/types/sportmonks';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Text } from '@/components/ui/text';
import { ScrollView, View } from 'react-native';

const FALLBACK_STORY_IMAGE =
  'https://images.unsplash.com/photo-1514302240736-b1fee5985889?auto=format&fit=crop&w=1500&q=60';

const resolveStoryImage = (thumbnail?: string | null) => {
  const raw = (thumbnail ?? '').trim();

  if (!raw) {
    return FALLBACK_STORY_IMAGE;
  }

  return raw;
};

const QUICK_ACTIONS = [
  { id: 'a1', label: 'Book Tickets' },
  { id: 'a2', label: 'Match Schedule' },
  { id: 'a3', label: 'Manage Profile' },
] as const;

const QUICK_ACTION_ROUTES: Record<(typeof QUICK_ACTIONS)[number]['id'], string> = {
  a1: '/(main)/(tabs)/tickets',
  a2: '/(main)/(tabs)/matches',
  a3: '/(main)/(tabs)/profile',
};

export default function HomeScreen() {
  const router = useRouter();
  const [stories, setStories] = useState<Story[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [matches, setMatches] = useState<SportmonksFixture[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadStories = async () => {
      try {
        setStoriesLoading(true);
        const response = await getStories();

        if (!mounted) {
          return;
        }

        setStories(response);
      } catch {
        if (mounted) {
          setStories([]);
        }
      } finally {
        if (mounted) {
          setStoriesLoading(false);
        }
      }
    };

    void loadStories();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadUpcomingMatches = async () => {
      try {
        setMatchesLoading(true);
        const response = await psl.fixtures();
        const fixtures = Array.isArray(response.data) ? response.data : [];

        if (!mounted) {
          return;
        }

        setMatches(fixtures);
      } catch {
        if (mounted) {
          setMatches([]);
        }
      } finally {
        if (mounted) {
          setMatchesLoading(false);
        }
      }
    };

    void loadUpcomingMatches();

    return () => {
      mounted = false;
    };
  }, []);

  const upcomingMatches = useMemo(() => {
    return [...matches]
      .filter((fixture) => isUpcomingStatus(fixture.status))
      .sort((a, b) => {
        const timeA = a.starting_at ? new Date(a.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
        const timeB = b.starting_at ? new Date(b.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
        return timeA - timeB;
      })
      .slice(0, 3);
  }, [matches]);

  const liveMatches = useMemo(() => {
    return [...matches]
      .filter((fixture) => isLiveStatus(fixture.status))
      .sort((a, b) => {
        const timeA = a.starting_at ? new Date(a.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
        const timeB = b.starting_at ? new Date(b.starting_at).getTime() : Number.MAX_SAFE_INTEGER;
        return timeA - timeB;
      })
      .slice(0, 3);
  }, [matches]);

  const storySlides = useMemo<CarouselSlide[]>(() => {
    const featuredStories = stories.filter((story) => story.isFeatured);
    const sourceStories = featuredStories.length > 0 ? featuredStories : stories;

    return sourceStories.slice(0, 8).map((story) => ({
      id: story.id,
      title: story.title,
      image: resolveStoryImage(story.thumbnail),
    }));
  }, [stories]);

  return (
    <ScrollView className="bg-background flex-1">
      <View className="gap-6 px-5 pb-10 pt-6">
        <View>
          <Text variant="h3">Home</Text>
          <Text className="text-muted-foreground mt-1 text-sm">
            Stories, fixtures, essentials.
          </Text>
        </View>

        {storiesLoading ? (
          <View className="border-border rounded-xl border p-4">
            <View className="bg-muted h-52 rounded-lg" />
          </View>
        ) : storySlides.length > 0 ? (
          <TopCarouselWidget
            slides={storySlides}
            onSlidePress={(slide) => {
              router.push({
                pathname: '/(main)/story/[id]',
                params: { id: slide.id },
              });
            }}
          />
        ) : null}

        {!matchesLoading && liveMatches.length > 0 ? (
          <UpcomingMatchesWidget
            title="Live Matches"
            matches={liveMatches}
            emptyText="No live matches right now."
            onSeeAll={() => router.push('/(main)/(tabs)/matches')}
            onMatchPress={(fixture) =>
              router.push({
                pathname: '/(main)/match/[id]',
                params: { id: String(fixture.id) },
              })
            }
          />
        ) : null}

        <UpcomingMatchesWidget
          matches={upcomingMatches}
          loading={matchesLoading}
          onSeeAll={() => router.push('/(main)/(tabs)/matches')}
          onMatchPress={(fixture) =>
            router.push({
              pathname: '/(main)/match/[id]',
              params: { id: String(fixture.id) },
            })
          }
        />
        <QuickActionsWidget
          actions={[...QUICK_ACTIONS]}
          onActionPress={(action) => {
            const route = QUICK_ACTION_ROUTES[action.id as keyof typeof QUICK_ACTION_ROUTES];
            if (route) {
              router.push(route as never);
            }
          }}
        />
      </View>
    </ScrollView>
  );
}
