import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Snackbar } from '@/components/ui/snackbar';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { getAuthErrorMessage, isAccountNotFoundError, requestPasswordReset } from '@/lib/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { z } from 'zod';

const forgotPasswordSchema = z.object({
  email: z.email('Enter a valid email address'),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
  });

  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    variant: 'success' | 'destructive';
  }>({
    visible: false,
    message: '',
    variant: 'success',
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    clearErrors('root');

    try {
      await requestPasswordReset(values.email.trim().toLowerCase());
      setSnackbar({
        visible: true,
        variant: 'success',
        message: 'Password reset email sent. Please check your inbox.',
      });
    } catch (error) {
      const message = isAccountNotFoundError(error)
        ? 'No account exists with this email address.'
        : getAuthErrorMessage(error);
      setError('root', {
        type: 'server',
        message,
      });
      setSnackbar({
        visible: true,
        variant: 'destructive',
        message,
      });
    }
  };

  return (
    <AuthPageLayout
      title="Forgot Password"
      subtitle="We will send you a link to reset your password.">

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          className="bg-background flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          alwaysBounceVertical={false}
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets>
          <View className="px-5 pt-6 pb-5">
            <View className="gap-5">
              <View className="gap-2">
                <Label nativeID="forgot-email-label" className="text-foreground text-base font-medium">
                  Email
                </Label>

                <View className="relative">
                  <View className="absolute top-0 bottom-0 left-3 z-10 justify-center">
                    <Icon as={Mail} className="text-muted-foreground size-4" />
                  </View>

                  <Controller
                    control={control}
                    name="email"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        aria-labelledby="forgot-email-label"
                        value={value}
                        onChangeText={(text) => {
                          clearErrors();
                          onChange(text);
                        }}
                        onFocus={() => clearErrors()}
                        onBlur={onBlur}
                        placeholder="Enter your account email"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        textContentType="emailAddress"
                        className={errors.email ? 'border-destructive h-12 pl-10' : 'h-12 pl-10'}
                      />
                    )}
                  />
                </View>

                {errors.email?.message ? (
                  <Text className="text-destructive text-xs">{errors.email.message}</Text>
                ) : null}
              </View>

              <Button
                onPress={handleSubmit(onSubmit)}
                size="lg"
                disabled={isSubmitting}
                className="h-12 w-full">
                <View className="relative w-full items-center justify-center">
                  {isSubmitting ? (
                    <View className="absolute left-2">
                      <Spinner className="text-primary-foreground size-4" />
                    </View>
                  ) : null}
                  <Text className="text-primary-foreground font-semibold">Send Reset Email</Text>
                </View>
              </Button>

              {errors.root?.message ? (
                <Text className="text-destructive text-center text-xs">{errors.root.message}</Text>
              ) : null}

              <Button className="self-center p-0" variant="link" onPress={() => router.replace('/(auth)/login')}>
                <Text className="text-sm">Back to Login</Text>
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar((prev) => ({ ...prev, visible: false }))}
        message={snackbar.message}
        variant={snackbar.variant}
        duration={3500}
      />
    </AuthPageLayout>
  );
}
