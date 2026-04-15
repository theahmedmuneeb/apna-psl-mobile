import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { getAuthErrorMessage, isEmailNotConfirmedError, signInWithPassword } from '@/lib/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import {
  View,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
  });

  const [isPasswordHidden, setIsPasswordHidden] = useState(true);

  const dismissAlert = () => {
    clearErrors();
  };

  const onSubmit = async (values: LoginFormValues) => {
    clearErrors('root');

    try {
      const normalizedEmail = values.email.trim().toLowerCase();
      await signInWithPassword(normalizedEmail, values.password);
      router.replace('/(app)');
    } catch (error) {
      const normalizedEmail = values.email.trim().toLowerCase();

      if (isEmailNotConfirmedError(error)) {
        router.dismissTo({
          pathname: '/(auth)/verify-signup',
          params: {
            email: normalizedEmail,
            source: 'login',
          },
        });
        return;
      }

      setError('root', {
        type: 'server',
        message: getAuthErrorMessage(error),
      });
    }
  };

  return (
    <AuthPageLayout
      title="Welcome, PSL Fan 👋"
      subtitle="Sign in for tickets, teams, and matchday updates.">

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <ScrollView
          className="bg-background flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          scrollEventThrottle={16}
          alwaysBounceVertical={false}
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="interactive">
          <View className="px-5 pt-5 pb-5">
            <View className="gap-5">
              <View className="gap-2">
                <Label nativeID="email-label" className="text-foreground text-base font-medium">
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
                        aria-labelledby="email-label"
                        value={value}
                        onChangeText={(text) => {
                          dismissAlert();
                          onChange(text);
                        }}
                        onFocus={dismissAlert}
                        onBlur={onBlur}
                        placeholder="Enter Email Address"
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

              <View className="gap-2">
                <Label nativeID="password-label" className="text-foreground text-base font-medium">
                  Password
                </Label>

                <View className="relative">
                  <View className="absolute top-0 bottom-0 left-3 z-10 justify-center">
                    <Icon as={Lock} className="text-muted-foreground size-4" />
                  </View>

                  <Controller
                    control={control}
                    name="password"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        aria-labelledby="password-label"
                        value={value}
                        onChangeText={(text) => {
                          dismissAlert();
                          onChange(text);
                        }}
                        onFocus={dismissAlert}
                        onBlur={onBlur}
                        placeholder="Enter Password"
                        secureTextEntry={isPasswordHidden}
                        autoCapitalize="none"
                        autoCorrect={false}
                        textContentType="password"
                        className={
                          errors.password
                            ? 'border-destructive h-12 pr-11 pl-10'
                            : 'h-12 pr-11 pl-10'
                        }
                      />
                    )}
                  />

                  <Button
                    variant="ghost"
                    size="icon"
                    onPress={() => {
                      dismissAlert();
                      setIsPasswordHidden((prev) => !prev);
                    }}
                    className="absolute top-1/2 right-1 h-9 w-9 -translate-y-1/2">
                    <Icon
                      as={isPasswordHidden ? EyeOff : Eye}
                      className="text-muted-foreground size-5"
                    />
                  </Button>
                </View>
                {errors.password?.message ? (
                  <Text className="text-destructive text-xs">{errors.password.message}</Text>
                ) : null}
              </View>

              <View className="items-end">
                <Button
                  className="p-0"
                  variant="link"
                  onPress={() => router.push('/(auth)/forgot-password')}>
                  <Text className="text-sm">Forgot Password?</Text>
                </Button>
              </View>

              <Button
                onPress={handleSubmit(onSubmit)}
                size="lg"
                disabled={isSubmitting}
                className="mt-1 h-12 w-full">
                <View className="relative w-full items-center justify-center">
                  {isSubmitting ? (
                    <View className="absolute left-2">
                      <Spinner className="text-primary-foreground size-4" />
                    </View>
                  ) : null}
                  <Text className="text-primary-foreground font-semibold">Sign In</Text>
                </View>
              </Button>

              {errors.root?.message ? (
                <Text className="text-destructive text-center text-xs">{errors.root.message}</Text>
              ) : null}

              <View className="mt-1 flex-row items-center justify-center gap-1">
                <Text className="text-muted-foreground text-sm">Don't have an account?</Text>
                <Button
                  className="p-0"
                  variant="link"
                  onPress={() => router.push('/(auth)/signup')}>
                  <Text className="text-sm font-medium">Register Now</Text>
                </Button>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthPageLayout>
  );
}
