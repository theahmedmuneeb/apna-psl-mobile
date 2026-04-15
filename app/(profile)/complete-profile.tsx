import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelectInput } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth';
import {
  createProfile,
  createProfileSchema,
} from '@/lib/server/profile/create-profile';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import cities from 'cities.json';
import { z } from 'zod';

const profileFormSchema = createProfileSchema.extend({
  dateOfBirth: createProfileSchema.shape.dateOfBirth.refine((value) => {
    const [dayText, monthText, yearText] = value.split('-');
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);

    const parsed = new Date(year, month - 1, day);
    return (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    );
  }, 'Enter a valid date'),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const genderOptions = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
] as const;

const pakistanCityNames = cities
  .filter((city) => city.country === 'PK' && city.name.trim().length > 0)
  .map((city) => city.name.trim());

const pakistanCityOptions: { label: string; value: string }[] = [...new Set(pakistanCityNames)]
  .sort((a, b) => a.localeCompare(b))
  .map((cityName) => ({
    label: cityName,
    value: cityName,
  }));

export default function CompleteProfileScreen() {
  const router = useRouter();
  const { session, signOut, setProfileExists } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      cnic: '',
      dateOfBirth: '',
      gender: 'male',
      city: '',
      address: '',
    },
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
  });

  const token = session?.access_token ?? null;

  const onSubmit = async (values: ProfileFormValues) => {
    clearErrors('root');

    if (!token) {
      setError('root', {
        type: 'auth',
        message: 'Session expired. Please login again.',
      });
      return;
    }

    try {
      await createProfile(token, {
        cnic: values.cnic,
        dateOfBirth: values.dateOfBirth,
        gender: values.gender,
        city: values.city.trim(),
        address: values.address.trim(),
      });

      setProfileExists(null);

      router.replace('/(profile)/select-team');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save profile';
      setError('root', {
        type: 'server',
        message,
      });
    }
  };

  const subtitle = useMemo(
    () => 'Complete your profile once to continue to the app.',
    []
  );

  return (
    <AuthPageLayout
      title="Complete Your Profile"
      subtitle={subtitle}
      showBackButton={false}>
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
                <Label nativeID="cnic-label" className="text-foreground text-base font-medium">
                  CNIC
                </Label>
                <Controller
                  control={control}
                  name="cnic"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      aria-labelledby="cnic-label"
                      value={value}
                      onChangeText={(text) => {
                        clearErrors('root');
                        onChange(text.replace(/\D/g, '').slice(0, 13));
                      }}
                      onBlur={onBlur}
                      placeholder="1234512345671"
                      keyboardType="number-pad"
                      maxLength={13}
                      className={errors.cnic ? 'border-destructive h-12' : 'h-12'}
                    />
                  )}
                />
                {errors.cnic?.message ? (
                  <Text className="text-destructive text-xs">{errors.cnic.message}</Text>
                ) : null}
              </View>

              <View className="gap-2">
                <Label nativeID="dob-label" className="text-foreground text-base font-medium">
                  Date Of Birth
                </Label>
                <Controller
                  control={control}
                  name="dateOfBirth"
                  render={({ field: { onChange, value } }) => (
                    <DateInput
                      value={value}
                      onChange={(nextValue) => {
                        clearErrors('root');
                        onChange(nextValue);
                      }}
                      placeholder="DD-MM-YYYY"
                      className={errors.dateOfBirth ? 'border-destructive' : ''}
                    />
                  )}
                />
                {errors.dateOfBirth?.message ? (
                  <Text className="text-destructive text-xs">{errors.dateOfBirth.message}</Text>
                ) : null}
              </View>

              <View className="gap-2">
                <Label nativeID="gender-label" className="text-foreground text-base font-medium">
                  Gender
                </Label>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field: { onChange, value } }) => (
                    <NativeSelectInput
                      value={value}
                      onChange={(nextValue) => {
                        clearErrors('root');
                        onChange(nextValue as ProfileFormValues['gender']);
                      }}
                      options={[...genderOptions]}
                      placeholder="Select gender"
                      modalTitle="Select Gender"
                      className={errors.gender ? 'border-destructive' : ''}
                    />
                  )}
                />
                {errors.gender?.message ? (
                  <Text className="text-destructive text-xs">{errors.gender.message}</Text>
                ) : null}
              </View>

              <View className="gap-2">
                <Label nativeID="city-label" className="text-foreground text-base font-medium">
                  City
                </Label>
                <Controller
                  control={control}
                  name="city"
                  render={({ field: { onChange, value } }) => (
                    <NativeSelectInput
                      value={value}
                      onChange={(nextValue) => {
                        clearErrors('root');
                        onChange(nextValue);
                      }}
                      options={pakistanCityOptions}
                      placeholder="Select city"
                      modalTitle="Select City"
                      className={errors.city ? 'border-destructive' : ''}
                    />
                  )}
                />
                {errors.city?.message ? (
                  <Text className="text-destructive text-xs">{errors.city.message}</Text>
                ) : null}
              </View>

              <View className="gap-2">
                <Label nativeID="address-label" className="text-foreground text-base font-medium">
                  Address
                </Label>
                <Controller
                  control={control}
                  name="address"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      aria-labelledby="address-label"
                      value={value}
                      onChangeText={(text) => {
                        clearErrors('root');
                        onChange(text);
                      }}
                      onBlur={onBlur}
                      placeholder="Model Town, Lahore"
                      className={errors.address ? 'border-destructive h-12' : 'h-12'}
                    />
                  )}
                />
                {errors.address?.message ? (
                  <Text className="text-destructive text-xs">{errors.address.message}</Text>
                ) : null}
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
                  <Text className="text-primary-foreground font-semibold">Save Profile</Text>
                </View>
              </Button>

              {errors.root?.message ? (
                <Text className="text-destructive text-center text-xs">{errors.root.message}</Text>
              ) : null}

              <Button variant="link" onPress={signOut} className="self-center">
                <Text className="text-sm">Logout</Text>
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthPageLayout>
  );
}
