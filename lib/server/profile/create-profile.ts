import { server } from '@/lib/server';
import { UserProfile } from '@/types/server';
import { z } from 'zod';

export const createProfileSchema = z.object({
  cnic: z
    .string()
    .regex(/^\d{13}$/, 'CNIC must be exactly 13 digits'),
  dateOfBirth: z
    .string()
    .regex(/^\d{2}-\d{2}-\d{4}$/, 'Date of birth must be in DD-MM-YYYY format'),
  gender: z.enum(['male', 'female', 'other']),
  city: z.string().trim().min(2, 'City is required'),
  address: z.string().trim().min(5, 'Address is required'),
});

export type CreateProfilePayload = z.infer<typeof createProfileSchema>;

export const createProfile = async (
  token: string | null,
  payload: CreateProfilePayload
): Promise<UserProfile> => {
  const response = await server.post<UserProfile>('/profile', payload, token);

  if (!response.success || !response.data) {
    throw new Error(response.message || 'Failed to create user profile');
  }

  return response.data;
};
