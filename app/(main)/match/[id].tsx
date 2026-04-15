import { Avatar, AvatarFallback, AvatarImage, AvatarTextFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Page } from '@/components/ui/page';
import { MatchCard } from '@/components/widgets/match-card';
import { ScreenHeader } from '@/components/widgets/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Ticket as TicketIcon } from 'lucide-react-native';
import { server } from '@/lib/server';
import { psl } from '@/lib/psl';
import { getMatchStatusMeta } from '@/lib/psl/status';
import {
  type SportmonksBattingCard,
  type SportmonksBall,
  type SportmonksBowlingCard,
  type SportmonksFixture,
  type SportmonksLineupItem,
} from '@/types/sportmonks';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

type MatchTab = 'Overview' | 'Scorecard' | 'Players' | 'Predictor';

const MATCH_TABS: MatchTab[] = ['Overview', 'Scorecard', 'Players', 'Predictor'];

const getTeamScore = (fixture: SportmonksFixture, teamId?: number) => {
  if (!teamId || !fixture.runs?.length) {
    return null;
  }

  const innings = fixture.runs.filter((item) => item.team_id === teamId);
  if (!innings.length) {
    return null;
  }

  const latest = innings[innings.length - 1];
  return {
    score: latest.score ?? 0,
    wickets: latest.wickets ?? 0,
    overs: latest.overs ?? 0,
  };
};

const scoreLabel = (fixture: SportmonksFixture, teamId?: number) => {
  const score = getTeamScore(fixture, teamId);
  if (!score) {
    return 'Yet to bat';
  }

  return `${score.score}/${score.wickets} (${score.overs} ov)`;
};

const sortBatting = (cards: SportmonksBattingCard[]) =>
  [...cards].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

const sortBowling = (cards: SportmonksBowlingCard[]) =>
  [...cards].sort((a, b) => (b.wickets ?? 0) - (a.wickets ?? 0));

const getPredictor = (fixture: SportmonksFixture) => {
  const teamAId = fixture.localteam?.id;
  const teamBId = fixture.visitorteam?.id;

  const teamAScore = getTeamScore(fixture, teamAId)?.score ?? 0;
  const teamBScore = getTeamScore(fixture, teamBId)?.score ?? 0;
  const diff = teamAScore - teamBScore;
  const teamAChance = Math.min(85, Math.max(15, 50 + diff * 2));
  const teamBChance = 100 - teamAChance;

  const leader =
    diff === 0
      ? 'Game looks balanced right now.'
      : diff > 0
        ? `${fixture.localteam?.name ?? 'Home side'} has momentum.`
        : `${fixture.visitorteam?.name ?? 'Away side'} has momentum.`;

  return { teamAChance, teamBChance, leader };
};

const ballEvent = (ball: SportmonksBall) => {
  if (ball.score?.is_wicket) {
    return 'W';
  }

  if (typeof ball.score?.runs === 'number') {
    return String(ball.score.runs);
  }

  return ball.score?.name ?? '-';
};

const playerShort = (name?: string) => {
  if (!name) {
    return 'PL';
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || name.slice(0, 2).toUpperCase();
};

const lineupPlayerId = (item: SportmonksLineupItem) => {
  if (item.player?.id) {
    return item.player.id;
  }

  if (item.resource === 'players' && item.id) {
    return item.id;
  }

  return undefined;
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

export default function MatchDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const fixtureId = Number(params.id);

  const [fixture, setFixture] = useState<SportmonksFixture | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [internalMatch, setInternalMatch] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MatchTab>('Overview');
  const statusMeta = getMatchStatusMeta(fixture?.status);
  const canShowDetailedTabs = statusMeta.isLive || statusMeta.category === 'finished';

  const tabsToShow = useMemo<MatchTab[]>(() => {
    if (!canShowDetailedTabs) {
      return ['Overview'];
    }

    if (statusMeta.isLive) {
      return ['Overview', 'Scorecard', 'Players', 'Predictor'];
    }

    return ['Overview', 'Scorecard', 'Players'];
  }, [canShowDetailedTabs, statusMeta.isLive]);

  useEffect(() => {
    if (!tabsToShow.includes(activeTab)) {
      setActiveTab('Overview');
    }
  }, [activeTab, tabsToShow]);

  const lineupPlayers = useMemo(() => {
    if (!fixture?.lineup?.length) {
      return [];
    }

    const playerMap = new Map<number, SportmonksLineupItem>();
    fixture.lineup.forEach((item) => {
      const playerId = lineupPlayerId(item);
      if (playerId) {
        playerMap.set(playerId, item);
      }
    });
    return Array.from(playerMap.values());
  }, [fixture?.lineup]);

  const teamABatting = useMemo(() => {
    const teamId = fixture?.localteam?.id;
    if (!teamId) {
      return [];
    }
    return sortBatting((fixture?.batting ?? []).filter((item) => item.team_id === teamId));
  }, [fixture?.batting, fixture?.localteam?.id]);

  const teamBBatting = useMemo(() => {
    const teamId = fixture?.visitorteam?.id;
    if (!teamId) {
      return [];
    }
    return sortBatting((fixture?.batting ?? []).filter((item) => item.team_id === teamId));
  }, [fixture?.batting, fixture?.visitorteam?.id]);

  const teamABowling = useMemo(() => {
    const teamId = fixture?.localteam?.id;
    if (!teamId) {
      return [];
    }
    return sortBowling((fixture?.bowling ?? []).filter((item) => item.team_id === teamId));
  }, [fixture?.bowling, fixture?.localteam?.id]);

  const teamBBowling = useMemo(() => {
    const teamId = fixture?.visitorteam?.id;
    if (!teamId) {
      return [];
    }
    return sortBowling((fixture?.bowling ?? []).filter((item) => item.team_id === teamId));
  }, [fixture?.bowling, fixture?.visitorteam?.id]);

  const teamAPlayers = useMemo(() => {
    const teamId = fixture?.localteam?.id;
    if (!teamId) {
      return [];
    }

    return lineupPlayers.filter((item) => (item.lineup?.team_id ?? item.team_id) === teamId);
  }, [fixture?.localteam?.id, lineupPlayers]);

  const teamBPlayers = useMemo(() => {
    const teamId = fixture?.visitorteam?.id;
    if (!teamId) {
      return [];
    }

    return lineupPlayers.filter((item) => (item.lineup?.team_id ?? item.team_id) === teamId);
  }, [fixture?.visitorteam?.id, lineupPlayers]);

  const predictor = useMemo(() => {
    if (!fixture) {
      return { teamAChance: 50, teamBChance: 50, leader: 'Awaiting match data.' };
    }
    return getPredictor(fixture);
  }, [fixture]);

  const recentBalls = useMemo(() => {
    const balls = fixture?.balls ?? [];
    return [...balls]
      .sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
      .slice(-18)
      .reverse();
  }, [fixture?.balls]);

  const openPlayer = (playerId?: number) => {
    if (!playerId) {
      return;
    }

    router.push({
      pathname: '/(main)/player/[id]',
      params: { id: String(playerId) },
    });
  };

  const headerTitle = useMemo(() => {
    if (!fixture) {
      return 'Match Details';
    }

    const local = teamShort(fixture.localteam?.name, fixture.localteam?.code);
    const visitor = teamShort(fixture.visitorteam?.name, fixture.visitorteam?.code);
    return `${local} vs ${visitor}`;
  }, [fixture]);

  const loadFixture = useCallback(
    async (silent = false) => {
      if (!Number.isFinite(fixtureId) || fixtureId <= 0) {
        setError('Unable to open this match right now.');
        setLoading(false);
        return;
      }

      try {
        if (silent) {
          setIsRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const response = await psl.fixtureByIdDetailed(fixtureId);
        setFixture(response.data ?? null);

        const matchesRes = await server.get<any[]>('/matches');
        if (matchesRes.success && Array.isArray(matchesRes.data)) {
          const match = matchesRes.data.find((m: any) => m.sportmonksMatchId === fixtureId);
          setInternalMatch(match || null);
        }
      } catch (err: unknown) {
        const message =
          typeof err === 'object' &&
          err !== null &&
          'message' in err &&
          typeof (err as { message?: unknown }).message === 'string'
            ? (err as { message: string }).message
            : 'Could not load this match right now.';

        if (!silent) {
          setError(message);
          setFixture(null);
        }
      } finally {
        if (silent) {
          setIsRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [fixtureId]
  );

  useEffect(() => {
    void loadFixture();
  }, [loadFixture]);

  useEffect(() => {
    if (!statusMeta.isLive) {
      return;
    }

    const interval = setInterval(() => {
      void loadFixture(true);
    }, 15000);

    return () => clearInterval(interval);
  }, [loadFixture, statusMeta.isLive]);

  const hasTickets = internalMatch?.availableTickets > 0;
  const isUpcoming = fixture?.status === 'NS';
  const showTicketsButton = hasTickets && isUpcoming;

  return (
    <Page edges={['top', 'bottom']} className="bg-background p-0">
      <ScreenHeader 
        title={headerTitle} 
        rightAction={
          showTicketsButton ? (
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              onPress={() => {
                router.push({
                  pathname: '/(main)/ticketing/enclosures' as any,
                  params: {
                    matchId: String(internalMatch.id),
                    stadiumId: String(internalMatch.stadium?.id),
                  },
                });
              }}
            >
              <Icon as={TicketIcon} className="size-4" />
            </Button>
          ) : undefined
        }
      />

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
      ) : null}

      {!loading && error ? (
        <View className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <Text className="text-sm font-medium text-destructive">Failed to load match</Text>
          <Text className="text-muted-foreground mt-1 text-sm">{error}</Text>
        </View>
      ) : null}

        {!loading && !error && fixture ? (
          <View className="gap-3">
          <MatchCard fixture={fixture} />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-1">
            <View className="flex-row gap-2">
              {tabsToShow.map((tab) => {
                const isActive = tab === activeTab;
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
          </ScrollView>

          {activeTab === 'Overview' ? (
            <View className="rounded-xl border border-border bg-card p-4">
              <Text className="text-sm font-semibold">Overview</Text>
              <View className="mt-2 flex-row items-center gap-2">
                <Badge variant={statusMeta.tone}>
                  <Text>{statusMeta.label}</Text>
                </Badge>
                {statusMeta.isLive ? (
                  <Badge variant="destructive">
                    <Text>LIVE</Text>
                  </Badge>
                ) : null}
              </View>
              <Text className="text-muted-foreground mt-3 text-sm">Round: {fixture.round ?? 'N/A'}</Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Venue: {fixture.venue?.name ?? 'N/A'}
                {fixture.venue?.city ? `, ${fixture.venue.city}` : ''}
              </Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                Toss won: {fixture.tosswon?.name ?? 'N/A'}
              </Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                {fixture.localteam?.name ?? 'Team A'}: {scoreLabel(fixture, fixture.localteam?.id)}
              </Text>
              <Text className="text-muted-foreground mt-1 text-sm">
                {fixture.visitorteam?.name ?? 'Team B'}: {scoreLabel(fixture, fixture.visitorteam?.id)}
              </Text>
              {fixture.note ? (
                <Text className="text-muted-foreground mt-2 text-sm">Match Note: {fixture.note}</Text>
              ) : null}
              {statusMeta.isLive ? (
                <View className="mt-3">
                  <Badge variant="destructive">
                    <Text>LIVE</Text>
                  </Badge>
                </View>
              ) : null}
            </View>
          ) : null}

          {statusMeta.isLive ? (
            <View className="rounded-xl border border-border bg-card p-4">
              <Text className="text-sm font-semibold">Live Score</Text>
              <View className="mt-2 rounded-lg border border-border/60 p-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-medium">{fixture.localteam?.name ?? 'Team A'}</Text>
                  <Text className="text-sm font-semibold">{scoreLabel(fixture, fixture.localteam?.id)}</Text>
                </View>
                <View className="mt-2 flex-row items-center justify-between">
                  <Text className="text-sm font-medium">{fixture.visitorteam?.name ?? 'Team B'}</Text>
                  <Text className="text-sm font-semibold">{scoreLabel(fixture, fixture.visitorteam?.id)}</Text>
                </View>
              </View>

              <Text className="mt-3 text-sm font-semibold">Recent Balls</Text>
              {recentBalls.length === 0 ? (
                <Text className="text-muted-foreground mt-2 text-sm">Ball-by-ball feed is not available yet.</Text>
              ) : (
                <View className="mt-2 flex-row flex-wrap gap-2">
                  {recentBalls.slice(0, 12).map((ball, index) => (
                    <View
                      key={`${ball.id ?? index}`}
                      className="rounded-md border border-border/70 px-2 py-1"
                    >
                      <Text className="text-xs font-semibold">
                        {ball.ball ?? '-'} · {ballEvent(ball)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : null}

          {activeTab === 'Scorecard' ? (
            <View className="gap-3">
              <View className="rounded-xl border border-border bg-card p-4">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold">{fixture.localteam?.name ?? 'Team A'} Batting</Text>
                  <Text className="text-muted-foreground text-xs">R (B)</Text>
                </View>
                {teamABatting.length === 0 ? (
                  <Text className="text-muted-foreground mt-2 text-sm">Batting card not available.</Text>
                ) : (
                  <View className="mt-2 gap-2">
                    {teamABatting.slice(0, 6).map((item, index) => (
                      <Pressable
                        key={`${item.id ?? index}`}
                        onPress={() => openPlayer(item.batsman?.id ?? item.player?.id ?? item.player_id)}
                        className="border-border/50 flex-row items-center justify-between rounded-lg border p-2"
                      >
                        <View className="mr-3 flex-row items-center gap-2">
                          <Avatar className="h-8 w-8" alt={item.batsman?.fullname ?? 'Player'}>
                            <AvatarImage source={{ uri: item.batsman?.image_path }} />
                            <AvatarFallback>
                              <AvatarTextFallback>
                                {playerShort(item.batsman?.fullname ?? item.player?.fullname)}
                              </AvatarTextFallback>
                            </AvatarFallback>
                          </Avatar>
                          <Text className="text-sm" numberOfLines={1}>
                            {item.batsman?.fullname ?? item.player?.fullname ?? 'Unknown'}
                          </Text>
                        </View>
                        <Text className="text-muted-foreground text-sm">
                          {item.score ?? 0} ({item.ball ?? 0})
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>

              <View className="rounded-xl border border-border bg-card p-4">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold">{fixture.visitorteam?.name ?? 'Team B'} Batting</Text>
                  <Text className="text-muted-foreground text-xs">R (B)</Text>
                </View>
                {teamBBatting.length === 0 ? (
                  <Text className="text-muted-foreground mt-2 text-sm">Batting card not available.</Text>
                ) : (
                  <View className="mt-2 gap-2">
                    {teamBBatting.slice(0, 6).map((item, index) => (
                      <Pressable
                        key={`${item.id ?? index}`}
                        onPress={() => openPlayer(item.batsman?.id ?? item.player?.id ?? item.player_id)}
                        className="border-border/50 flex-row items-center justify-between rounded-lg border p-2"
                      >
                        <View className="mr-3 flex-row items-center gap-2">
                          <Avatar className="h-8 w-8" alt={item.batsman?.fullname ?? 'Player'}>
                            <AvatarImage source={{ uri: item.batsman?.image_path }} />
                            <AvatarFallback>
                              <AvatarTextFallback>
                                {playerShort(item.batsman?.fullname ?? item.player?.fullname)}
                              </AvatarTextFallback>
                            </AvatarFallback>
                          </Avatar>
                          <Text className="text-sm" numberOfLines={1}>
                            {item.batsman?.fullname ?? item.player?.fullname ?? 'Unknown'}
                          </Text>
                        </View>
                        <Text className="text-muted-foreground text-sm">
                          {item.score ?? 0} ({item.ball ?? 0})
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>

              <View className="rounded-xl border border-border bg-card p-4">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold">Top Bowlers</Text>
                  <Text className="text-muted-foreground text-xs">W/R (Ov)</Text>
                </View>
                {[...teamABowling, ...teamBBowling].length === 0 ? (
                  <Text className="text-muted-foreground mt-2 text-sm">Bowling card not available.</Text>
                ) : (
                  <View className="mt-2 gap-2">
                    {[...teamABowling, ...teamBBowling].slice(0, 8).map((item, index) => (
                      <Pressable
                        key={`${item.id ?? index}`}
                        onPress={() => openPlayer(item.bowler?.id ?? item.player?.id ?? item.player_id)}
                        className="border-border/50 flex-row items-center justify-between rounded-lg border p-2"
                      >
                        <View className="mr-3 flex-row items-center gap-2">
                          <Avatar className="h-8 w-8" alt={item.bowler?.fullname ?? 'Player'}>
                            <AvatarImage source={{ uri: item.bowler?.image_path }} />
                            <AvatarFallback>
                              <AvatarTextFallback>
                                {playerShort(item.bowler?.fullname ?? item.player?.fullname)}
                              </AvatarTextFallback>
                            </AvatarFallback>
                          </Avatar>
                          <Text className="text-sm" numberOfLines={1}>
                            {item.bowler?.fullname ?? item.player?.fullname ?? 'Unknown'}
                          </Text>
                        </View>
                        <Text className="text-muted-foreground text-sm">
                          {item.wickets ?? 0}/{item.runs ?? 0} ({item.overs ?? 0} ov)
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </View>
          ) : null}

          {activeTab === 'Players' ? (
            <View className="gap-3">
              <View className="rounded-xl border border-border bg-card p-4">
                <Text className="text-sm font-semibold">{fixture.localteam?.name ?? 'Team A'} Squad</Text>
                {teamAPlayers.length === 0 ? (
                  <Text className="text-muted-foreground mt-2 text-sm">No listed players for this team yet.</Text>
                ) : (
                  <View className="mt-2 gap-2">
                    {teamAPlayers.map((item, index) => {
                      const playerId = lineupPlayerId(item);
                      const fullName = item.player?.fullname ?? item.fullname ?? 'Unknown Player';

                      return (
                        <Pressable
                          key={`a-${playerId ?? index}`}
                          onPress={() => {
                            if (!playerId) {
                              return;
                            }
                            router.push({
                              pathname: '/(main)/player/[id]',
                              params: { id: String(playerId) },
                            });
                          }}
                          className="border-border/60 flex-row items-center justify-between rounded-lg border p-3"
                        >
                          <View className="mr-3 flex-1 flex-row items-center gap-2">
                            <Avatar className="h-9 w-9" alt={fullName}>
                              <AvatarImage source={{ uri: item.player?.image_path ?? item.image_path }} />
                              <AvatarFallback>
                                <AvatarTextFallback>{playerShort(fullName)}</AvatarTextFallback>
                              </AvatarFallback>
                            </Avatar>
                            <Text className="text-sm" numberOfLines={1}>
                              {fullName}
                            </Text>
                          </View>
                          <View className="flex-row items-center gap-1">
                            {item.captain || item.lineup?.captain ? (
                              <Badge variant="secondary">
                                <Text>C</Text>
                              </Badge>
                            ) : null}
                            {item.wicketkeeper || item.lineup?.wicketkeeper ? (
                              <Badge variant="outline">
                                <Text>WK</Text>
                              </Badge>
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <View className="rounded-xl border border-border bg-card p-4">
                <Text className="text-sm font-semibold">{fixture.visitorteam?.name ?? 'Team B'} Squad</Text>
                {teamBPlayers.length === 0 ? (
                  <Text className="text-muted-foreground mt-2 text-sm">No listed players for this team yet.</Text>
                ) : (
                  <View className="mt-2 gap-2">
                    {teamBPlayers.map((item, index) => {
                      const playerId = lineupPlayerId(item);
                      const fullName = item.player?.fullname ?? item.fullname ?? 'Unknown Player';

                      return (
                        <Pressable
                          key={`b-${playerId ?? index}`}
                          onPress={() => {
                            if (!playerId) {
                              return;
                            }
                            router.push({
                              pathname: '/(main)/player/[id]',
                              params: { id: String(playerId) },
                            });
                          }}
                          className="border-border/60 flex-row items-center justify-between rounded-lg border p-3"
                        >
                          <View className="mr-3 flex-1 flex-row items-center gap-2">
                            <Avatar className="h-9 w-9" alt={fullName}>
                              <AvatarImage source={{ uri: item.player?.image_path ?? item.image_path }} />
                              <AvatarFallback>
                                <AvatarTextFallback>{playerShort(fullName)}</AvatarTextFallback>
                              </AvatarFallback>
                            </Avatar>
                            <Text className="text-sm" numberOfLines={1}>
                              {fullName}
                            </Text>
                          </View>
                          <View className="flex-row items-center gap-1">
                            {item.captain || item.lineup?.captain ? (
                              <Badge variant="secondary">
                                <Text>C</Text>
                              </Badge>
                            ) : null}
                            {item.wicketkeeper || item.lineup?.wicketkeeper ? (
                              <Badge variant="outline">
                                <Text>WK</Text>
                              </Badge>
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          ) : null}

          {activeTab === 'Predictor' && statusMeta.isLive ? (
            <View className="rounded-xl border border-border bg-card p-4">
              <Text className="text-sm font-semibold">Win Predictor</Text>
              <Text className="text-muted-foreground mt-2 text-sm">{predictor.leader}</Text>

              <View className="mt-4 h-3 w-full flex-row overflow-hidden rounded-full bg-secondary">
                <View
                  className="bg-primary h-full"
                  style={{ width: `${predictor.teamAChance}%` }}
                />
                <View
                  className="bg-muted h-full"
                  style={{ width: `${predictor.teamBChance}%` }}
                />
              </View>

              <View className="mt-3 flex-row items-center justify-between">
                <Text className="text-sm font-medium">{fixture.localteam?.name ?? 'Team A'}</Text>
                <Text className="text-sm font-semibold">{predictor.teamAChance}%</Text>
              </View>
              <View className="mt-1 flex-row items-center justify-between">
                <Text className="text-sm font-medium">{fixture.visitorteam?.name ?? 'Team B'}</Text>
                <Text className="text-sm font-semibold">{predictor.teamBChance}%</Text>
              </View>
            </View>
          ) : null}
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}
