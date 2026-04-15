export type MatchStatusCategory =
  | 'upcoming'
  | 'finished'
  | 'live'
  | 'break'
  | 'lunch'
  | 'dinner'
  | 'postponed'
  | 'interrupted'
  | 'abandoned'
  | 'delayed'
  | 'cancelled'
  | 'unknown';

export type MatchStatusTone = 'default' | 'secondary' | 'destructive' | 'outline';

export type MatchStatusMeta = {
  raw: string;
  label: string;
  category: MatchStatusCategory;
  isLive: boolean;
  tone: MatchStatusTone;
};

const LIVE_STATUSES = new Set([
  '1st Innings',
  '2nd Innings',
  '3rd Innings',
  '4th Innings',
  'Stump Day 1',
  'Stump Day 2',
  'Stump Day 3',
  'Stump Day 4',
  'Innings Break',
]);

export const getMatchStatusMeta = (status?: string | null): MatchStatusMeta => {
  const value = status?.trim() ?? '';

  if (value === 'NS') {
    return { raw: value, label: 'Not Started', category: 'upcoming', isLive: false, tone: 'default' };
  }

  if (value === 'Finished') {
    return { raw: value, label: 'Finished', category: 'finished', isLive: false, tone: 'secondary' };
  }

  if (LIVE_STATUSES.has(value)) {
    return { raw: value, label: value, category: 'live', isLive: true, tone: 'destructive' };
  }

  if (value === 'Tea Break') {
    return { raw: value, label: 'Tea Break', category: 'break', isLive: false, tone: 'outline' };
  }

  if (value === 'Lunch') {
    return { raw: value, label: 'Lunch', category: 'lunch', isLive: false, tone: 'outline' };
  }

  if (value === 'Dinner') {
    return { raw: value, label: 'Dinner', category: 'dinner', isLive: false, tone: 'outline' };
  }

  if (value === 'Postp.') {
    return { raw: value, label: 'Postponed', category: 'postponed', isLive: false, tone: 'outline' };
  }

  if (value === 'Int.') {
    return {
      raw: value,
      label: 'Interrupted',
      category: 'interrupted',
      isLive: false,
      tone: 'outline',
    };
  }

  if (value === 'Aban.') {
    return {
      raw: value,
      label: 'Abandoned',
      category: 'abandoned',
      isLive: false,
      tone: 'outline',
    };
  }

  if (value === 'Delayed') {
    return { raw: value, label: 'Delayed', category: 'delayed', isLive: false, tone: 'outline' };
  }

  if (value === 'Cancl.') {
    return {
      raw: value,
      label: 'Cancelled',
      category: 'cancelled',
      isLive: false,
      tone: 'destructive',
    };
  }

  if (!value) {
    return { raw: '', label: 'Unknown', category: 'unknown', isLive: false, tone: 'outline' };
  }

  return { raw: value, label: value, category: 'unknown', isLive: false, tone: 'outline' };
};

export const isUpcomingStatus = (status?: string | null) => getMatchStatusMeta(status).category === 'upcoming';

export const isFinishedStatus = (status?: string | null) => getMatchStatusMeta(status).category === 'finished';

export const isLiveStatus = (status?: string | null) => getMatchStatusMeta(status).isLive;
