import 'react-native-get-random-values';
import '@/global.css';

import { Spinner } from '@/components/ui/spinner';
import { AuthProvider, useAuth } from '@/lib/auth';
import { getProfile } from '@/lib/server/profile/get-profile';
import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as React from 'react';
import { View } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { useUniwind } from 'uniwind';
import {
  GoogleSans_400Regular,
  GoogleSans_600SemiBold,
  GoogleSans_700Bold,
  useFonts,
} from '@expo-google-fonts/google-sans';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export default function RootLayout() {
  const { theme } = useUniwind();

  const [fontsLoaded, fontsLoadError] = useFonts({
    GoogleSans_400Regular,
    GoogleSans_600SemiBold,
    GoogleSans_700Bold,
  });

  if (!fontsLoaded || fontsLoadError) return null;

  return (
    <ThemeProvider value={NAV_THEME[theme ?? 'light']}>
      <PaperProvider>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
        <PortalHost />
      </PaperProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { session, isLoading, profileExists, setProfileExists, profileGateRefreshNonce } =
    useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [isProfileLoading, setIsProfileLoading] = React.useState(false);
  const [requiredProfileRoute, setRequiredProfileRoute] = React.useState<
    | '/(profile)/complete-profile'
    | '/(profile)/select-team'
    | '/(profile)/connect-wallet'
    | '/(profile)/profile-error'
    | null
  >(null);

  const inAuthGroup = segments[0] === '(auth)';
  const inProfileGroup = segments[0] === '(profile)';
  const inMainGroup = segments[0] === '(main)';
  const hasResolvedSegment = segments.length > 0;
  const currentProfileRoute = inProfileGroup ? `/(profile)/${segments[1] ?? ''}` : null;
  const isAuthOrProfileResolving =
    isLoading || (session && (isProfileLoading || profileExists === null));

  const routeMatchesTarget = React.useMemo(() => {
    if (!session) {
      return inAuthGroup;
    }

    if (requiredProfileRoute) {
      return inProfileGroup && currentProfileRoute === requiredProfileRoute;
    }

    return inMainGroup;
  }, [
    currentProfileRoute,
    inAuthGroup,
    inMainGroup,
    inProfileGroup,
    requiredProfileRoute,
    session,
  ]);

  const shouldHoldNavigator =
    isAuthOrProfileResolving || (hasResolvedSegment && !routeMatchesTarget);

  React.useEffect(() => {
    if (!session) {
      setIsProfileLoading(false);
      setProfileExists(null);
      setRequiredProfileRoute(null);
      return;
    }

    let isMounted = true;

    const checkProfile = async () => {
      setIsProfileLoading(true);

      try {
        const profile = await getProfile(session.access_token);
        if (!isMounted) {
          return;
        }
        if (!profile) {
          setProfileExists(false);
          setRequiredProfileRoute('/(profile)/complete-profile');
          return;
        }

        setProfileExists(true);
        if (!profile.team) {
          setRequiredProfileRoute('/(profile)/select-team');
          return;
        }

        if (typeof profile.wallet === 'string' && profile.wallet.trim().length > 0) {
          setRequiredProfileRoute(null);
          return;
        }

        setRequiredProfileRoute('/(profile)/connect-wallet');
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message.toLowerCase() : '';
        const isProfileMissing =
          message.includes('profile not found') ||
          message.includes('not found') ||
          message.includes('no profile');

        if (isProfileMissing) {
          setProfileExists(false);
          setRequiredProfileRoute('/(profile)/complete-profile');
          return;
        }

        // Non-not-found failures should show a dedicated error screen instead of onboarding routes.
        setProfileExists(true);
        setRequiredProfileRoute('/(profile)/profile-error');
      } finally {
        if (isMounted) {
          setIsProfileLoading(false);
        }
      }
    };

    void checkProfile();

    return () => {
      isMounted = false;
    };
  }, [profileGateRefreshNonce, session?.access_token, setProfileExists]);

  React.useEffect(() => {
    if (isAuthOrProfileResolving) {
      return;
    }

    if (!session && !inAuthGroup) {
      router.replace('/(auth)');
      return;
    }

    if (!session) {
      return;
    }

    if (requiredProfileRoute && !inProfileGroup) {
      router.replace(requiredProfileRoute);
      return;
    }

    if (requiredProfileRoute && inProfileGroup && currentProfileRoute !== requiredProfileRoute) {
      router.replace(requiredProfileRoute);
      return;
    }

    if (!requiredProfileRoute && inProfileGroup) {
      router.replace('/(main)/(tabs)/home');
      return;
    }

    if (inAuthGroup) {
      router.replace(requiredProfileRoute ?? '/(main)/(tabs)/home');
    }
  }, [
    currentProfileRoute,
    inAuthGroup,
    inProfileGroup,
    isAuthOrProfileResolving,
    requiredProfileRoute,
    router,
    session,
  ]);

  if (shouldHoldNavigator) {
    return (
      <View className="bg-background flex-1 items-center justify-center">
        <Spinner className="size-6" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
