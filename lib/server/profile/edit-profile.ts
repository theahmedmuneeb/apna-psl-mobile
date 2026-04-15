import { server } from '@/lib/server';
import { UserProfile } from '@/types/server';
import { z } from 'zod';

function isAgeBetween5And149(dateString: string): boolean {
  const [dayText, monthText, yearText] = dateString.split('-');
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);

  const parsed = new Date(year, month - 1, day);
  const isSameDate =
    parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;

  if (!isSameDate) {
    return false;
  }

  const now = new Date();
  let age = now.getFullYear() - year;
  const hasHadBirthdayThisYear =
    now.getMonth() > month - 1 || (now.getMonth() === month - 1 && now.getDate() >= day);

  if (!hasHadBirthdayThisYear) {
    age -= 1;
  }

  return age >= 5 && age < 150;
}

export const editProfileSchema = z
  .object({
    cnic: z
      .string()
      .trim()
      .regex(/^\d{13}$/, 'CNIC must be exactly 13 digits without dashes')
      .optional(),
    dateOfBirth: z
      .string()
      .trim()
      .regex(/^\d{2}-\d{2}-\d{4}$/, 'Date must be in DD-MM-YYYY format')
      .refine(
        isAgeBetween5And149,
        'Date of birth must be at least 5 years old and less than 150 years old'
      )
      .optional(),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
    city: z.string().trim().max(80).optional(),
    address: z.string().trim().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required to update profile',
  });

export type EditProfilePayload = z.infer<typeof editProfileSchema>;

export const editProfile = async (
  token: string | null,
  payload: EditProfilePayload
): Promise<UserProfile> => {
  const validatedPayload = editProfileSchema.parse(payload);

  const response = await server.patch<UserProfile>('/profile', validatedPayload, token);

  if (!response.success || !response.data) {
    throw new Error(response.message || 'Failed to update profile');
  }

  return response.data;
};
