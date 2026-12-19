export type FocusMode = 'inactive' | 'active';

export interface FocusSession {
  id: string;

  mode: FocusMode;

  startedAt: number | null;

  endsAt: number | null;

  durationMinutes: number;
}

export interface FocusSettings {
  additionalBlockedDomains: string[];

  defaultDurationMinutes: number;
}

export interface RestrictionState {
  isActive: boolean;

  blockedDomains: string[];
}