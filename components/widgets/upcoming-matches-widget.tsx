import { Text } from '@/components/ui/text';
import { type SportmonksFixture } from '@/types/sportmonks';
import { View } from 'react-native';
import { MatchCard, MatchCardSkeleton } from './match-card';
import { SectionHeader } from './section-header';

type UpcomingMatchesWidgetProps = {
  matches: SportmonksFixture[];
  loading?: boolean;
  onSeeAll?: () => void;
  onMatchPress?: (fixture: SportmonksFixture) => void;
  title?: string;
  emptyText?: string;
};

export function UpcomingMatchesWidget({
  matches,
  loading = false,
  onSeeAll,
  onMatchPress,
  title = 'Upcoming Matches',
  emptyText = 'No upcoming matches available right now.',
}: UpcomingMatchesWidgetProps) {
  return (
    <View>
      <SectionHeader
        title={title}
        actionLabel="See all"
        onActionPress={onSeeAll}
      />

      <View className="gap-3">
        {loading
          ? Array.from({ length: 3 }, (_, index) => `home-match-skeleton-${index}`).map((key) => (
              <MatchCardSkeleton key={key} />
            ))
          : null}

        {!loading
          ? matches.map((match) => (
              <MatchCard key={match.id} fixture={match} onPress={onMatchPress} />
            ))
          : null}
        {!loading && matches.length === 0 ? (
          <Text className="text-muted-foreground text-xs">{emptyText}</Text>
        ) : null}
      </View>
    </View>
  );
}
