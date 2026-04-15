import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Snackbar } from '@/components/ui/snackbar';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { getAuthErrorMessage, resendSignupConfirmation } from '@/lib/auth';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

type FeedbackState = {
  type: 'error' | 'success';
  message: string;
} | null;

export default function VerifySignupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; source?: string }>();

  const email = useMemo(
    () => (typeof params.email === 'string' ? params.email : ''),
    [params.email]
  );

  const source = useMemo(
    () => (typeof params.source === 'string' ? params.source : ''),
    [params.source]
  );

  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [isResending, setIsResending] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    variant: 'success' | 'destructive';
  }>({
    visible: false,
    message: '',
    variant: 'success',
  });

  const onResend = async () => {
    if (!email) {
      const message = 'Email was not provided. Please register again.';
      setFeedback({ type: 'error', message });
      setSnackbar({ visible: true, message, variant: 'destructive' });
      return;
    }

    setFeedback(null);
    setIsResending(true);

    try {
      await resendSignupConfirmation(email);

      setFeedback({
        type: 'success',
        message: 'A new confirmation email has been sent.',
      });
      setSnackbar({
        visible: true,
        message: 'Confirmation email sent. Please check your inbox.',
        variant: 'success',
      });
    } catch (error) {
      const message = getAuthErrorMessage(error);
      setFeedback({
        type: 'error',
        message,
      });
      setSnackbar({ visible: true, message, variant: 'destructive' });
    } finally {
      setIsResending(false);
    }
  };

  const onBackToLogin = () => {
    router.dismissTo('/(auth)');
    router.push('/(auth)/login');
  };

  return (
    <AuthPageLayout
      title="Verify Signup"
      subtitle="Confirm your account from the email link"
      showBackButton={false}>

      <View className="bg-background flex-1 px-5 pt-7 pb-5">
        <View className="border-border bg-muted/30 mb-7 flex-row items-start gap-3 rounded-xl border p-4">
          <View className="bg-primary/10 mt-0.5 rounded-md p-2">
            <Icon as={MailCheck} className="text-primary size-5" />
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-foreground text-sm font-medium">
              {source === 'login' ? 'Email not verified for' : 'Confirmation email sent to'}
            </Text>
            <Text className="text-muted-foreground text-sm">{email || 'your email address'}</Text>
            <Text className="text-muted-foreground mt-1 text-xs">
              {source === 'login'
                ? 'Please verify your email first, then log in again.'
                : 'Open your inbox and click the verification link to activate your account.'}
            </Text>
          </View>
        </View>

        <View className="mb-7 gap-4">
          {feedback?.message ? (
            <Text
              className={
                feedback.type === 'error'
                  ? 'text-destructive text-center text-sm'
                  : 'text-primary text-center text-sm'
              }>
              {feedback.message}
            </Text>
          ) : null}
        </View>

        <Button size="lg" onPress={onBackToLogin} className="h-12 w-full">
          <Text className="text-primary-foreground font-semibold">Back to Login</Text>
        </Button>

        <View className="mt-4 flex-row items-center justify-center gap-1">
          <Text className="text-muted-foreground text-sm">Did not receive email?</Text>
          <Button
            className="p-0"
            variant="link"
            disabled={isResending}
            onPress={() => {
              void onResend();
            }}>
            <View className="flex-row items-center gap-2">
              {isResending ? <Spinner className="size-4" /> : null}
              <Text className="text-sm font-medium">Resend Email</Text>
            </View>
          </Button>
        </View>

        <Snackbar
          visible={snackbar.visible}
          onDismiss={() => setSnackbar((prev) => ({ ...prev, visible: false }))}
          message={snackbar.message}
          variant={snackbar.variant}
          duration={3500}
        />
      </View>
    </AuthPageLayout>
  );
}
