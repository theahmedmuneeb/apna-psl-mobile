import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarTextFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { NativeSelectInput } from '@/components/ui/native-select';
import { Snackbar, type SnackbarVariant } from '@/components/ui/snackbar';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth';
import { getProfile } from '@/lib/server/profile/get-profile';
import { setTeam } from '@/lib/server/profile/set-team';
import { getAllTeams } from '@/lib/server/team/get-all-teams';
import { unlinkWallet } from '@/lib/server/wallet/unlinkWallet';
import { clearWalletConnectSessions } from '@/lib/wallet/walletconnect';
import { PSLTeam, UserProfile } from '@/types/server';
import { useRouter } from 'expo-router';
import { Repeat2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { Uniwind } from 'uniwind';
import { config } from '@/lib/config';

function getInitials(text: string): string {
  const source = text.trim();
  if (!source) {
    return 'PSL';
  }

  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export default function ProfileScreen() {
  const router = useRouter();
  const { session, user, signOut, refreshProfileGate } = useAuth();
  const token = session?.access_token ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    variant: SnackbarVariant;
  }>({
    visible: false,
    message: '',
    variant: 'default',
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isTeamOpen, setIsTeamOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const [teams, setTeams] = useState<PSLTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [isTeamsLoading, setIsTeamsLoading] = useState(true);
  const [isTeamSaving, setIsTeamSaving] = useState(false);
  const [isWalletChanging, setIsWalletChanging] = useState(false);
  const [themePreference, setThemePreference] = useState<'light' | 'dark' | 'system'>('system');

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!token) {
        if (isMounted) {
          setSnackbar({
            visible: true,
            message: 'Session expired. Please login again.',
            variant: 'destructive',
          });
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);

      try {
        const nextProfile = await getProfile(token);
        if (!isMounted) {
          return;
        }

        setProfile(nextProfile);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unable to load your profile.';
        setSnackbar({
          visible: true,
          message,
          variant: 'destructive',
        });
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const displayName = useMemo(() => {
    const fullName = profile?.fullName?.trim();
    if (fullName) {
      return fullName;
    }

    return user?.email ?? 'PSL Fan';
  }, [profile?.fullName, user?.email]);

  const teamOptions = useMemo(() => {
    return teams.map((item) => ({ label: item.name, value: item.id }));
  }, [teams]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    const loadTeams = async () => {
      // Don't reload if we already have teams
      if (teams.length > 0) {
        return;
      }

      setIsTeamsLoading(true);

      try {
        const allTeams = await getAllTeams(token);
        if (!isMounted) {
          return;
        }

        setTeams(allTeams);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unable to load teams.';
        setSnackbar({ visible: true, message, variant: 'destructive' });
      } finally {
        if (isMounted) {
          setIsTeamsLoading(false);
        }
      }
    };

    void loadTeams();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Handle selected team initialization once both profile and teams are ready
  useEffect(() => {
    if (teams.length > 0) {
      setSelectedTeamId((prev) => prev || profile?.team?.id || teams[0]?.id || '');
    }
  }, [teams, profile?.team?.id]);

  const handleSaveTeam = async () => {
    if (!token) {
      setSnackbar({
        visible: true,
        message: 'Session expired. Please login again.',
        variant: 'destructive',
      });
      return;
    }

    if (!selectedTeamId) {
      setSnackbar({
        visible: true,
        message: 'Please select a team first.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsTeamSaving(true);
      const updatedProfile = await setTeam(token, selectedTeamId);
      setProfile(updatedProfile);
      setSnackbar({ visible: true, message: 'Team updated successfully.', variant: 'success' });
      setIsTeamOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to update team.';
      setSnackbar({ visible: true, message, variant: 'destructive' });
    } finally {
      setIsTeamSaving(false);
    }
  };

  const handleApplyTheme = () => {
    Uniwind.setTheme(themePreference);
    setIsSettingsOpen(false);
  };

  const handleSignOut = () => {
    setIsLogoutOpen(false);
    void signOut();
  };

  const handleChangeWallet = async () => {
    if (!token) {
      setSnackbar({
        visible: true,
        message: 'Session expired. Please login again.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsWalletChanging(true);
      await clearWalletConnectSessions();
      await unlinkWallet(token);
      setProfile((previous) => (previous ? { ...previous, wallet: null } : previous));
      setSnackbar({
        visible: true,
        message: 'Wallet unlinked. Connect your wallet again.',
        variant: 'success',
      });
      refreshProfileGate();
      router.replace('/(profile)/connect-wallet');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to change wallet.';
      setSnackbar({ visible: true, message, variant: 'destructive' });
    } finally {
      setIsWalletChanging(false);
    }
  };

  return (
    <View className="bg-background flex-1">
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-5 pb-10 pt-6">
        <View>
          <Text variant="h3">Profile</Text>
          <Text className="text-muted-foreground mt-1 text-sm">
            Manage your account and preferences.
          </Text>
        </View>

        <Card>
          <CardContent className="gap-4 px-4 py-5">
            <View className="items-center gap-2">
              {isLoading ? (
                <>
                  <Skeleton className="size-20 rounded-full" />
                  <Skeleton className="mt-1 h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </>
              ) : (
                <>
                  <Avatar className="size-20" alt={displayName}>
                    <AvatarFallback>
                      <AvatarTextFallback>{getInitials(displayName)}</AvatarTextFallback>
                    </AvatarFallback>
                  </Avatar>
                  <Text className="mt-1 text-base font-semibold">{displayName}</Text>
                  <Text className="text-muted-foreground text-sm">{user?.email ?? ''}</Text>
                </>
              )}
            </View>

            <View className="border-border/70 flex-row items-center gap-3 rounded-xl border p-3">
              {isLoading ? (
                <Skeleton className="h-11 w-11 rounded-full" />
              ) : profile?.team?.logo ? (
                <Image
                  source={{ uri: profile.team.logo }}
                  className="h-11 w-11"
                  resizeMode="contain"
                />
              ) : (
                <Avatar className="size-11" alt="Team">
                  <AvatarFallback>
                    <AvatarTextFallback>TEAM</AvatarTextFallback>
                  </AvatarFallback>
                </Avatar>
              )}

              <View className="flex-1">
                {isLoading ? (
                  <>
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="mt-2 h-3 w-20" />
                  </>
                ) : (
                  <>
                    <Text className="text-sm font-semibold">
                      {profile?.team?.name ?? 'No team selected'}
                    </Text>
                    <Text className="text-muted-foreground text-xs">Current team</Text>
                  </>
                )}
              </View>

              <Button
                variant="outline"
                size="sm"
                onPress={() => setIsTeamOpen(true)}
                disabled={isLoading || isTeamsLoading || teams.length === 0}>
                <Icon as={Repeat2} className="size-4" />
              </Button>
            </View>

            <View className="gap-3">
              <Button
                variant="outline"
                className="h-11"
                onPress={() => router.push('/(main)/edit-profile')}>
                <Text className="font-semibold">Edit Profile</Text>
              </Button>

              <Button variant="outline" className="h-11" onPress={() => setIsSettingsOpen(true)}>
                <Text className="font-semibold">Theme</Text>
              </Button>

              <Button variant="outline" className="h-11" onPress={() => setIsAboutOpen(true)}>
                <Text className="font-semibold">About</Text>
              </Button>

              <Button
                variant="outline"
                className="h-11"
                onPress={handleChangeWallet}
                disabled={isWalletChanging || isLoading}>
                {isWalletChanging ? <Spinner className="size-4" /> : null}
                <Text className="font-semibold">Change Wallet</Text>
              </Button>

              <Button variant="destructive" className="h-11" onPress={() => setIsLogoutOpen(true)}>
                <Text className="font-semibold text-white">Logout</Text>
              </Button>
            </View>
          </CardContent>
        </Card>

        <Dialog open={isTeamOpen} onOpenChange={setIsTeamOpen}>
          <DialogContent className="w-[95%] max-w-none p-4 sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Change Team</DialogTitle>
            </DialogHeader>

            {isTeamsLoading ? (
              <Skeleton className="h-12 w-full rounded-md" />
            ) : (
              <NativeSelectInput
                value={selectedTeamId}
                onChange={setSelectedTeamId}
                options={teamOptions}
                placeholder="Select team"
                modalTitle="Select Team"
              />
            )}

            <DialogFooter>
              <Button disabled={isTeamsLoading || isTeamSaving} onPress={handleSaveTeam}>
                {isTeamSaving ? <Spinner className="text-primary-foreground size-4" /> : null}
                <Text className="text-primary-foreground">Save</Text>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <DialogContent className="w-[95%] max-w-none p-4 sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Theme</DialogTitle>
            </DialogHeader>

            <NativeSelectInput
              value={themePreference}
              onChange={(nextValue) => {
                setThemePreference(nextValue as 'light' | 'dark' | 'system');
              }}
              options={[
                { label: 'System', value: 'system' },
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
              ]}
              placeholder="Select theme"
              modalTitle="App Theme"
            />

            <DialogFooter>
              <Button onPress={handleApplyTheme}>
                <Text className="text-primary-foreground font-semibold">Apply</Text>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isAboutOpen} onOpenChange={setIsAboutOpen}>
          <DialogContent className="w-[95%] max-w-none p-4 sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>About</DialogTitle>
            </DialogHeader>

            <View className="gap-1">
              <Text className="text-sm">Version: 1.0.0</Text>
              <Text className="text-sm">Build: 2026.04.14</Text>
              <Text className="text-sm">Support: {config.app.supportEmail}</Text>
              <Text className="text-muted-foreground mt-2 text-xs">
                Apna PSL is your official matchday companion for the full season experience. Stay
                updated with fixtures, manage your fan identity, personalize team preferences, and
                handle wallet connectivity securely in one streamlined app built for speed and
                reliability.
              </Text>
            </View>

            <DialogFooter>
              <Button onPress={() => setIsAboutOpen(false)}>
                <Text className="text-primary-foreground font-semibold">Done</Text>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isLogoutOpen} onOpenChange={setIsLogoutOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Logout</AlertDialogTitle>
              <AlertDialogDescription>Are you sure you want to log out?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={handleSignOut}>
                <Text className="text-primary-foreground">Logout</Text>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </ScrollView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar((previous) => ({ ...previous, visible: false }))}
        message={snackbar.message}
        variant={snackbar.variant}
      />
    </View>
  );
}
