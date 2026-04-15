import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelectInput } from '@/components/ui/native-select';
import { Page } from '@/components/ui/page';
import { Snackbar, type SnackbarVariant } from '@/components/ui/snackbar';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { ScreenHeader } from '@/components/widgets/screen-header';
import { useAuth } from '@/lib/auth';
import {
  editProfile,
  editProfileSchema,
  type EditProfilePayload,
} from '@/lib/server/profile/edit-profile';
import { getProfile } from '@/lib/server/profile/get-profile';
import { UserProfile } from '@/types/server';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

type ProfileFormState = {
  cnic: string;
  dateOfBirth: string;
  gender: EditProfilePayload['gender'];
  city: string;
  address: string;
};

const GENDER_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer_not_to_say' },
] as const;

function formatServerDateToDmy(value: string | null): string {
  if (!value) {
    return '';
  }

  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    return value;
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return '';
  }

  const day = String(parsedDate.getDate()).padStart(2, '0');
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const year = String(parsedDate.getFullYear());
  return `${day}-${month}-${year}`;
}

function buildFormState(profile: UserProfile): ProfileFormState {
  return {
    cnic: profile.cnic ?? '',
    dateOfBirth: formatServerDateToDmy(profile.dateOfBirth),
    gender: profile.gender ?? 'prefer_not_to_say',
    city: profile.city ?? '',
    address: profile.address ?? '',
  };
}

export default function EditProfileScreen() {
  const { session } = useAuth();
  const token = session?.access_token ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileFormState>({
    cnic: '',
    dateOfBirth: '',
    gender: 'prefer_not_to_say',
    city: '',
    address: '',
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    variant: SnackbarVariant;
  }>({
    visible: false,
    message: '',
    variant: 'default',
  });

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

        if (!nextProfile) {
          setSnackbar({
            visible: true,
            message: 'Profile not found. Please complete it first.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }

        setProfile(nextProfile);
        setForm(buildFormState(nextProfile));
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unable to load profile.';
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

  const handleSaveProfile = async () => {
    if (!token) {
      setSnackbar({
        visible: true,
        message: 'Session expired. Please login again.',
        variant: 'destructive',
      });
      return;
    }

    if (!profile) {
      setSnackbar({
        visible: true,
        message: 'Profile not found. Please complete your profile first.',
        variant: 'destructive',
      });
      return;
    }

    const payload: Partial<EditProfilePayload> = {};
    const cnic = form.cnic.trim();
    const dateOfBirth = form.dateOfBirth.trim();
    const city = form.city.trim();
    const address = form.address.trim();
    const currentDob = formatServerDateToDmy(profile.dateOfBirth);

    if (cnic && cnic !== (profile.cnic ?? '')) {
      payload.cnic = cnic;
    }

    if (dateOfBirth && dateOfBirth !== currentDob) {
      payload.dateOfBirth = dateOfBirth;
    }

    if (form.gender && form.gender !== (profile.gender ?? 'prefer_not_to_say')) {
      payload.gender = form.gender;
    }

    if (city && city !== (profile.city ?? '')) {
      payload.city = city;
    }

    if (address && address !== (profile.address ?? '')) {
      payload.address = address;
    }

    const parsed = editProfileSchema.safeParse(payload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      setSnackbar({
        visible: true,
        message: firstIssue ?? 'Please provide valid profile details.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSaving(true);
      const updatedProfile = await editProfile(token, parsed.data);
      setProfile(updatedProfile);
      setForm(buildFormState(updatedProfile));
      setSnackbar({
        visible: true,
        message: 'Profile updated successfully.',
        variant: 'success',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      setSnackbar({
        visible: true,
        message,
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Page edges={['bottom', 'top']} className="px-0 pt-0 pb-10">
      <ScreenHeader title="Edit Profile" />

      <View className="gap-4 px-5 pt-5">
        {isLoading ? (
          <View className="gap-4">
            <View className="gap-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-12 w-full" />
            </View>
            <View className="gap-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-12 w-full" />
            </View>
            <View className="gap-2">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-12 w-full" />
            </View>
            <View className="gap-2">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-12 w-full" />
            </View>
            <View className="gap-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-12 w-full" />
            </View>
          </View>
        ) : (
          <>
            <View className="gap-2">
              <Label nativeID="profile-cnic-label">CNIC</Label>
              <Input
                aria-labelledby="profile-cnic-label"
                value={form.cnic}
                onChangeText={(value) => {
                  setForm((previous) => ({
                    ...previous,
                    cnic: value.replace(/\D/g, '').slice(0, 13),
                  }));
                }}
                keyboardType="number-pad"
                maxLength={13}
                placeholder="1234512345671"
                className="h-12"
              />
            </View>

            <View className="gap-2">
              <Label nativeID="profile-dob-label">Date of Birth</Label>
              <DateInput
                value={form.dateOfBirth}
                onChange={(value) => {
                  setForm((previous) => ({ ...previous, dateOfBirth: value }));
                }}
                placeholder="DD-MM-YYYY"
              />
            </View>

            <View className="gap-2">
              <Label nativeID="profile-gender-label">Gender</Label>
              <NativeSelectInput
                value={form.gender ?? 'prefer_not_to_say'}
                onChange={(nextValue) => {
                  setForm((previous) => ({
                    ...previous,
                    gender: nextValue as EditProfilePayload['gender'],
                  }));
                }}
                options={[...GENDER_OPTIONS]}
                placeholder="Select gender"
                modalTitle="Select Gender"
              />
            </View>

            <View className="gap-2">
              <Label nativeID="profile-city-label">City</Label>
              <Input
                aria-labelledby="profile-city-label"
                value={form.city}
                onChangeText={(value) => {
                  setForm((previous) => ({ ...previous, city: value }));
                }}
                placeholder="Lahore"
                className="h-12"
              />
            </View>

            <View className="gap-2">
              <Label nativeID="profile-address-label">Address</Label>
              <Input
                aria-labelledby="profile-address-label"
                value={form.address}
                onChangeText={(value) => {
                  setForm((previous) => ({ ...previous, address: value }));
                }}
                placeholder="Model Town, Lahore"
                className="h-12"
              />
            </View>
          </>
        )}

        <Button onPress={handleSaveProfile} disabled={isSaving || isLoading} className="h-12">
          {isSaving ? <Spinner className="text-primary-foreground size-4" /> : null}
          <Text className="text-primary-foreground font-semibold">Save Profile</Text>
        </Button>
      </View>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar((previous) => ({ ...previous, visible: false }))}
        message={snackbar.message}
        variant={snackbar.variant}
      />
    </Page>
  );
}
