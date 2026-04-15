import { server } from '@/lib/server';
import { Story } from '@/types/server';

export const getStoryById = async (id: string) => {
  const normalizedId = id.trim();

  if (!normalizedId) {
    throw new Error('Story ID is required');
  }

  const storyRes = await server.get<Story | null>(`/stories/${normalizedId}`);

  if (!storyRes.success) {
    throw new Error(storyRes.message || 'Failed to fetch story');
  }

  return storyRes.data;
};
