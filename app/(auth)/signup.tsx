import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { getAuthErrorMessage, signUpWithPassword } from '@/lib/auth';
import { config } from '@/lib/config';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { z } from 'zod';

const signupSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.email('Enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Password confirmation required'),
    acceptTerms: z.boolean().refine((value) => value === true, {
      message: 'You must accept the Terms and Conditions',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupScreen() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    clearErrors,
    setError,
    watch,
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
  });

  const [isPasswordHidden, setIsPasswordHidden] = useState(true);
  const [isConfirmPasswordHidden, setIsConfirmPasswordHidden] = useState(true);

  const acceptTerms = watch('acceptTerms');

  const dismissErrors = () => {
    clearErrors();
  };

  const onSubmit = async (values: SignupFormValues) => {
    clearErrors('root');

    const normalizedEmail = values.email.trim().toLowerCase();

    try {
      const result = await signUpWithPassword(normalizedEmail, values.password, {
        name: values.name.trim(),
      });

      if (result.isAlreadyRegistered) {
        setError('root', {
          type: 'server',
          message: 'An account with this email already exists. Please sign in instead.',
        });
        return;
      }

      if (result.session) {
        router.replace('/(app)');
        return;
      }

      router.dismissTo({
        pathname: '/(auth)/verify-signup',
        params: { email: normalizedEmail, source: 'signup' },
      });
    } catch (error) {
      setError('root', {
        type: 'server',
        message: getAuthErrorMessage(error),
      });
    }
  };

  return (
    <AuthPageLayout
      title="Create A New Account 🚀"
      subtitle={`Join ${config.app.name} and enjoy exclusive benefits`}>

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
                <Label nativeID="name-label" className="text-foreground text-base font-medium">
                  Full Name
                </Label>

                <Controller
                  control={control}
                  name="name"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View className="gap-1.5">
                      <View className="relative">
                        <View className="absolute top-0 bottom-0 left-3 z-10 justify-center">
                          <Icon as={User} className="text-muted-foreground size-4" />
                        </View>
                        <Input
                          aria-labelledby="name-label"
                          value={value}
                          onChangeText={(text) => {
                            dismissErrors();
                            onChange(text);
                          }}
                          onFocus={dismissErrors}
                          onBlur={onBlur}
                          placeholder="Enter Your Full Name"
                          autoCorrect={false}
                          className={errors.name ? 'border-destructive h-12 pl-10' : 'h-12 pl-10'}
                        />
                      </View>
                      {errors.name?.message ? (
                        <Text className="text-destructive text-xs">{errors.name.message}</Text>
                      ) : null}
                    </View>
                  )}
                />
              </View>

              <View className="gap-2">
                <Label nativeID="email-label" className="text-foreground text-base font-medium">
                  Email
                </Label>

                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View className="gap-1.5">
                      <View className="relative">
                        <View className="absolute top-0 bottom-0 left-3 z-10 justify-center">
                          <Icon as={Mail} className="text-muted-foreground size-4" />
                        </View>
                        <Input
                          aria-labelledby="email-label"
                          value={value}
                          onChangeText={(text) => {
                            dismissErrors();
                            onChange(text);
                          }}
                          onFocus={dismissErrors}
                          onBlur={onBlur}
                          placeholder="Enter Email Address"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          textContentType="emailAddress"
                          className={errors.email ? 'border-destructive h-12 pl-10' : 'h-12 pl-10'}
                        />
                      </View>
                      {errors.email?.message ? (
                        <Text className="text-destructive text-xs">{errors.email.message}</Text>
                      ) : null}
                    </View>
                  )}
                />
              </View>

              <View className="gap-2">
                <Label nativeID="password-label" className="text-foreground text-base font-medium">
                  Password
                </Label>

                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View className="gap-1.5">
                      <View className="relative">
                        <View className="absolute top-0 bottom-0 left-3 z-10 justify-center">
                          <Icon as={Lock} className="text-muted-foreground size-4" />
                        </View>
                        <Input
                          aria-labelledby="password-label"
                          value={value}
                          onChangeText={(text) => {
                            dismissErrors();
                            onChange(text);
                          }}
                          onFocus={dismissErrors}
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
                        <Button
                          variant="ghost"
                          size="icon"
                          onPress={() => {
                            dismissErrors();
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
                  )}
                />
              </View>

              <View className="gap-2">
                <Label
                  nativeID="confirm-password-label"
                  className="text-foreground text-base font-medium">
                  Confirm Password
                </Label>

                <Controller
                  control={control}
                  name="confirmPassword"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View className="gap-1.5">
                      <View className="relative">
                        <View className="absolute top-0 bottom-0 left-3 z-10 justify-center">
                          <Icon as={Lock} className="text-muted-foreground size-4" />
                        </View>
                        <Input
                          aria-labelledby="confirm-password-label"
                          value={value}
                          onChangeText={(text) => {
                            dismissErrors();
                            onChange(text);
                          }}
                          onFocus={dismissErrors}
                          onBlur={onBlur}
                          placeholder="Confirm Password"
                          secureTextEntry={isConfirmPasswordHidden}
                          autoCapitalize="none"
                          autoCorrect={false}
                          textContentType="password"
                          className={
                            errors.confirmPassword
                              ? 'border-destructive h-12 pr-11 pl-10'
                              : 'h-12 pr-11 pl-10'
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onPress={() => {
                            dismissErrors();
                            setIsConfirmPasswordHidden((prev) => !prev);
                          }}
                          className="absolute top-1/2 right-1 h-9 w-9 -translate-y-1/2">
                          <Icon
                            as={isConfirmPasswordHidden ? EyeOff : Eye}
                            className="text-muted-foreground size-5"
                          />
                        </Button>
                      </View>
                      {errors.confirmPassword?.message ? (
                        <Text className="text-destructive text-xs">
                          {errors.confirmPassword.message}
                        </Text>
                      ) : null}
                    </View>
                  )}
                />
              </View>

              <View className="gap-2">
                <View className="border-border bg-muted/30 flex-row items-start gap-3 rounded-lg border p-3">
                  <Controller
                    control={control}
                    name="acceptTerms"
                    render={({ field: { onChange, value } }) => (
                      <Switch
                        checked={value}
                        onCheckedChange={(nextValue) => {
                          dismissErrors();
                          onChange(nextValue);
                        }}
                        aria-labelledby="terms-label"
                        className="mt-1"
                      />
                    )}
                  />

                  <Text nativeID="terms-label" className="text-foreground flex-1 text-sm leading-5">
                    I agree to the{' '}
                    <Text className="text-primary text-sm font-semibold" onPress={() => {}}>
                      Terms and Conditions
                    </Text>{' '}
                    and{' '}
                    <Text className="text-primary text-sm font-semibold" onPress={() => {}}>
                      Privacy Policy
                    </Text>
                  </Text>
                </View>
                {errors.acceptTerms?.message ? (
                  <Text className="text-destructive text-xs">{errors.acceptTerms.message}</Text>
                ) : null}
              </View>

              <Button
                onPress={handleSubmit(onSubmit)}
                size="lg"
                disabled={isSubmitting || !acceptTerms}
                className="mt-2 h-12 w-full">
                <View className="relative w-full items-center justify-center">
                  {isSubmitting ? (
                    <View className="absolute left-2">
                      <Spinner className="text-primary-foreground size-4" />
                    </View>
                  ) : null}
                  <Text className="text-primary-foreground font-semibold">
                    Create A New Account
                  </Text>
                </View>
              </Button>

              {errors.root?.message ? (
                <Text className="text-destructive text-center text-xs">{errors.root.message}</Text>
              ) : null}

              <View className="flex-row items-center justify-center gap-1">
                <Text className="text-muted-foreground text-sm">Already have an account?</Text>
                <Button className="p-0" variant="link" onPress={() => router.push('/(auth)/login')}>
                  <Text className="text-sm font-medium">Sign In</Text>
                </Button>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthPageLayout>
  );
}
