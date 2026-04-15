import { Avatar, AvatarFallback, AvatarImage, AvatarTextFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { getMatchStatusMeta } from '@/lib/psl/status';
import { type SportmonksFixture } from '@/types/sportmonks';
import { Pressable, View } from 'react-native';

type MatchCardProps = {
  fixture: SportmonksFixture;
  onPress?: (fixture: SportmonksFixture) => void;
  ticketQuantity?: number;
  hideStatus?: boolean;
};

const formatMatchDate = (value?: string) => {
  if (!value) {
    return 'Date TBD';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date TBD';
  }

  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const teamShort = (name?: string, code?: string) => {
  if (code && code.trim().length > 0) {
    return code;
  }

  if (!name) {
    return 'TBD';
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || name.slice(0, 3).toUpperCase();
};

export function MatchCard({ fixture, onPress, ticketQuantity, hideStatus }: MatchCardProps) {
  const teamAName = fixture.localteam?.name ?? 'TBD';
  const teamBName = fixture.visitorteam?.name ?? 'TBD';
  const teamAShort = teamShort(fixture.localteam?.name, fixture.localteam?.code);
  const teamBShort = teamShort(fixture.visitorteam?.name, fixture.visitorteam?.code);
  const venue = fixture.venue?.name ?? 'Venue TBD';
  const city = fixture.venue?.city ? `, ${fixture.venue.city}` : '';
  const statusMeta = getMatchStatusMeta(fixture.status);

  return (
    <Pressable onPress={() => onPress?.(fixture)}>
      <Card className="py-0">
        <CardContent className="px-4 py-4">
          <View className="flex-row items-center justify-between">
            <View className="items-center gap-1.5">
              <Avatar className="h-10 w-10 rounded-none" alt={teamAName}>
                <AvatarImage source={{ uri: fixture.localteam?.image_path }} />
                <AvatarFallback>
                  <AvatarTextFallback>{teamAShort}</AvatarTextFallback>
                </AvatarFallback>
              </Avatar>
              <Text className="text-[11px] font-semibold">{teamAShort}</Text>
            </View>

            <View className="items-center px-4">
              <Text className="text-muted-foreground text-[10px] uppercase">vs</Text>
              <Text className="mt-1 text-xs font-medium">{formatMatchDate(fixture.starting_at)}</Text>
            </View>

            <View className="items-center gap-1.5">
              <Avatar className="h-10 w-10 rounded-none" alt={teamBName}>
                <AvatarImage source={{ uri: fixture.visitorteam?.image_path }} />
                <AvatarFallback>
                  <AvatarTextFallback>{teamBShort}</AvatarTextFallback>
                </AvatarFallback>
              </Avatar>
              <Text className="text-[11px] font-semibold">{teamBShort}</Text>
            </View>
          </View>

          <View className="mt-3 border-t border-border/60 pt-3">
            <Text className="text-sm font-semibold" numberOfLines={1}>
              {teamAName} vs {teamBName}
            </Text>
            <Text className="text-muted-foreground mt-1 text-xs" numberOfLines={1}>
              {venue}
              {city}
            </Text>
            <View className="mt-2 flex-row items-center gap-2">
              {ticketQuantity !== undefined ? (
                <Badge variant="default" className="bg-primary/20 border-primary shadow-none border">
                  <Text className="text-primary font-sans-semibold">🎟️ {ticketQuantity} Tickets Left</Text>
                </Badge>
              ) : !hideStatus ? (
                <>
                  <Badge variant={statusMeta.tone}>
                    <Text>{statusMeta.label}</Text>
                  </Badge>
                  {statusMeta.isLive ? (
                    <Badge variant="destructive">
                      <Text>LIVE</Text>
                    </Badge>
                  ) : null}
                </>
              ) : null}
            </View>
          </View>
        </CardContent>
      </Card>
    </Pressable>
  );
}

export function MatchCardSkeleton() {
  return (
    <View className="rounded-xl border border-border p-4">
      <View className="flex-row items-center justify-between">
        <View className="items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-3 w-10" />
        </View>
        <View className="items-center gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-16" />
        </View>
        <View className="items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-3 w-10" />
        </View>
      </View>
      <View className="mt-3 gap-2 border-t border-border/60 pt-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </View>
    </View>
  );
}
