import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth';
import { useState } from 'react';
import { View } from 'react-native';

export default function ProfileErrorScreen() {
  const { refreshProfileGate, signOut } = useAuth();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = () => {
    setIsRetrying(true);
    refreshProfileGate();
    setIsRetrying(false);
  };

  return (
    <AuthPageLayout
      title="Something went wrong"
      subtitle="We couldn't load your profile right now."
      showBackButton={false}>
      <View className="bg-background flex-1 px-5 py-5">
        <Card className="py-0">
          <CardContent className="gap-3 py-5">
            <Text className="text-sm">
              The server is currently unavailable or returned an unexpected response. Please try
              again.
            </Text>

            <Button onPress={handleRetry} disabled={isRetrying} size="lg" className="h-11 w-full">
              <Text className="text-primary-foreground font-semibold">
                {isRetrying ? 'Retrying...' : 'Try Again'}
              </Text>
            </Button>

            <Button variant="link" onPress={signOut} className="self-center">
              <Text className="text-sm">Logout</Text>
            </Button>
          </CardContent>
        </Card>
      </View>
    </AuthPageLayout>
  );
}
