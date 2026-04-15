import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth';
import { getProfile } from '@/lib/server/profile/get-profile';
import { setTeam } from '@/lib/server/profile/set-team';
import { getAllTeams } from '@/lib/server/team/get-all-teams';
import { PSLTeam } from '@/types/server';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';

export default function SelectTeamScreen() {
  const router = useRouter();
  const { session, signOut, setProfileExists } = useAuth();

  const token = session?.access_token ?? null;

  const [teams, setTeams] = useState<PSLTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!token) {
        setErrorMessage('Session expired. Please login again.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [profile, teams] = await Promise.all([getProfile(token), getAllTeams(token)]);

        if (!isMounted) {
          return;
        }

        if (!profile) {
          setProfileExists(false);
          router.replace('/(profile)/complete-profile');
          return;
        }

        if (profile.team) {
          router.replace(profile.wallet ? '/(main)/(tabs)/home' : '/(profile)/connect-wallet');
          return;
        }

        setTeams(teams);
        const randomTeam = teams.length > 0 ? teams[Math.floor(Math.random() * teams.length)] : null;
        setSelectedTeamId(randomTeam?.id ?? '');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unable to load teams';
        setErrorMessage(message);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [router, setProfileExists, token]);

  const subtitle = useMemo(
    () => 'Choose your PSL team to personalize your app experience.',
    []
  );

  const handleSaveTeam = async () => {
    if (!token) {
      setErrorMessage('Session expired. Please login again.');
      return;
    }

    if (!selectedTeamId) {
      setErrorMessage('Please select a team first.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const updatedProfile = await setTeam(token, selectedTeamId);
      setProfileExists(null);

      router.replace(updatedProfile.wallet ? '/(main)/(tabs)/home' : '/(profile)/connect-wallet');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save your team';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthPageLayout
      title="Select Team"
      subtitle={subtitle}
      showBackButton={false}>
      <ScrollView
        className="bg-background flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        scrollEventThrottle={16}
        alwaysBounceVertical={false}
        keyboardDismissMode="interactive">
        <View className="px-5 pt-5 pb-5">
          <View className="gap-5">
            {isLoading ? (
              <View className="items-center py-6">
                <Spinner className="size-6" />
              </View>
            ) : (
              <View className="flex-row flex-wrap justify-between gap-y-3">
                {teams.map((team) => {
                  const isSelected = selectedTeamId === team.id;

                  return (
                    <Pressable
                      key={team.id}
                      className="w-[48.5%]"
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => {
                        setErrorMessage(null);
                        setSelectedTeamId(team.id);
                      }}>
                      <Card className={isSelected ? 'border-primary bg-primary/5 py-4' : 'py-4'}>
                        <CardContent className="items-center px-4">
                          <View className="h-6" />

                          <View className="h-16 w-16 overflow-hidden rounded-xl border border-border bg-accent p-2">
                            <AspectRatio ratio={1}>
                              <Image
                                source={{ uri: team.logo }}
                                className="h-full w-full"
                                resizeMode="contain"
                              />
                            </AspectRatio>
                          </View>

                          <Text className="text-foreground mt-2 text-center text-lg font-semibold">
                            {team.short || team.name}
                          </Text>
                        </CardContent>
                      </Card>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Button onPress={handleSaveTeam} size="lg" disabled={isLoading || isSubmitting} className="h-12 w-full">
              <View className="relative w-full items-center justify-center">
                {isSubmitting ? (
                  <View className="absolute left-2">
                    <Spinner className="text-primary-foreground size-4" />
                  </View>
                ) : null}
                <Text className="text-primary-foreground font-semibold">Save</Text>
              </View>
            </Button>

            {errorMessage ? (
              <Text className="text-destructive text-center text-xs">{errorMessage}</Text>
            ) : null}

            <Button variant="link" onPress={signOut} className="self-center">
              <Text className="text-sm">Logout</Text>
            </Button>
          </View>
        </View>
      </ScrollView>
    </AuthPageLayout>
  );
}
