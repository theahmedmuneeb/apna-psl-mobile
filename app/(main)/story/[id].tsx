import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Page } from '@/components/ui/page';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { ScreenHeader } from '@/components/widgets/screen-header';
import { getStoryById } from '@/lib/server/story/get-story-by-id';
import { type Story } from '@/types/server';
import { useLocalSearchParams } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';

const FALLBACK_STORY_IMAGE =
  'https://images.unsplash.com/photo-1514302240736-b1fee5985889?auto=format&fit=crop&w=1500&q=60';

const resolveStoryImage = (thumbnail?: string | null) => {
  const raw = (thumbnail ?? '').trim();

  if (!raw) {
    return FALLBACK_STORY_IMAGE;
  }

  return raw;
};

const formatStoryDate = (value?: string) => {
  if (!value) {
    return 'N/A';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const decodeHtmlEntities = (value: string) => {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, digits: string) => String.fromCharCode(Number.parseInt(digits, 10)));
};

const htmlToPlainText = (html?: string | null) => {
  const raw = html ?? '';

  return decodeHtmlEntities(
    raw
      .replace(/<\s*br\s*\/?\s*>/gi, '\n')
      .replace(/<\s*\/p\s*>/gi, '\n\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+\n/g, '\n')
      .replace(/\n\s+/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
  ).trim();
};

export default function StoryDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadStory = async () => {
      const storyId = (rawId ?? '').trim();

      if (!storyId) {
        if (mounted) {
          setError('Unable to open this story.');
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const result = await getStoryById(storyId);
        if (!mounted) {
          return;
        }

        if (!result) {
          setError('Story not found.');
          setStory(null);
          return;
        }

        setStory(result);
      } catch (caughtError) {
        if (!mounted) {
          return;
        }

        const message =
          caughtError instanceof Error ? caughtError.message : 'Could not load story right now.';
        setError(message);
        setStory(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void loadStory();

    return () => {
      mounted = false;
    };
  }, [rawId]);

  const createdDateLabel = useMemo(() => formatStoryDate(story?.createdAt), [story?.createdAt]);
  const contentText = useMemo(() => htmlToPlainText(story?.content), [story?.content]);

  return (
    <Page edges={['top', 'bottom']} className="bg-background p-0">
      <ScreenHeader title={loading || !story ? '' : story.title} />

      <ScrollView
        className="bg-background flex-1"
        contentContainerClassName="px-5 pb-10 pt-4"
        scrollEventThrottle={16}
        alwaysBounceVertical={false}>
        {loading ? (
          <View className="gap-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-8 w-11/12" />
            <Skeleton className="h-52 w-full rounded-xl" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-10/12" />
          </View>
        ) : error ? (
          <Card className="border-destructive/30 bg-destructive/5 py-0">
            <CardContent className="py-4">
              <Text className="text-sm font-semibold text-destructive">Failed to load story</Text>
              <Text className="text-muted-foreground mt-1 text-sm">{error}</Text>
            </CardContent>
          </Card>
        ) : story ? (
          <View className="gap-4">
            <View className="flex-row items-center gap-2">
              <Icon as={CalendarDays} className="text-muted-foreground size-4" />
              <Text className="text-muted-foreground text-sm">{createdDateLabel}</Text>
            </View>

            <Text className="text-2xl font-semibold leading-8">{story.title}</Text>

            <Image
              source={{ uri: resolveStoryImage(story.thumbnail) }}
              className="h-56 w-full rounded-xl"
              resizeMode="cover"
            />

            <Text className="text-base leading-7">{contentText || 'No story content available.'}</Text>
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}
