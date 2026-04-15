import { server } from '@/lib/server';
import { Story } from '@/types/server';

export const getStories = async () => {
  const storiesRes = await server.get<Story[] | null>('/stories');

  if (!storiesRes.success) {
    throw new Error(storiesRes.message || 'Failed to fetch stories');
  }

  return Array.isArray(storiesRes.data) ? storiesRes.data : [];
};
