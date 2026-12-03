import { type ExitKey, type QuestionId } from '../config/applicationConfig.ts';
import {
  INITIAL_ANSWERS,
  INITIAL_TRACKING,
  isValidUuid,
  type ApplicationAnswers,
  type TrackingMetadata,
} from './validation.ts';

export const STORAGE_KEY = 'iyp_discovery_application_v1';

export type ScreenState =
  | { type: 'intro' }
  | { type: 'question'; questionId: QuestionId }
  | { type: 'exit'; exitKey: ExitKey }
  | { type: 'calendar' };

export interface PersistedProgress {
  submission_id: string;
  screen: Exclude<ScreenState, { type: 'calendar' }>;
  answers: ApplicationAnswers;
  tracking: TrackingMetadata;
}

export function generateSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // RFC4122 v4 fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function loadProgress(storage: Pick<Storage, 'getItem' | 'removeItem'> | null): PersistedProgress | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    if (!parsed || typeof parsed !== 'object') return null;

    // Never restore a crisis answer or crisis screen
    if (
      parsed.answers?.support_sought === 'crisis' ||
      (parsed.screen?.type === 'exit' && parsed.screen.exitKey === 'crisis')
    ) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }

    const submissionId =
      typeof parsed.submission_id === 'string' && isValidUuid(parsed.submission_id)
        ? parsed.submission_id
        : generateSubmissionId();

    const screen: PersistedProgress['screen'] =
      parsed.screen &&
      typeof parsed.screen === 'object' &&
      (parsed.screen.type === 'intro' ||
        parsed.screen.type === 'question' ||
        parsed.screen.type === 'exit')
        ? parsed.screen
        : { type: 'intro' };

    const answers: ApplicationAnswers = {
      ...INITIAL_ANSWERS,
      ...(parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {}),
      current_season: Array.isArray(parsed.answers?.current_season)
        ? parsed.answers.current_season.filter((v): v is string => typeof v === 'string')
        : [],
      tried: Array.isArray(parsed.answers?.tried)
        ? parsed.answers.tried.filter((v): v is string => typeof v === 'string')
        : [],
      marketing_consent: Boolean(parsed.answers?.marketing_consent),
    };

    if (answers.support_sought === 'crisis') {
      storage.removeItem(STORAGE_KEY);
      return null;
    }

    const tracking: TrackingMetadata = {
      ...INITIAL_TRACKING,
      ...(parsed.tracking && typeof parsed.tracking === 'object' ? parsed.tracking : {}),
    };

    return {
      submission_id: submissionId,
      screen,
      answers,
      tracking,
    };
  } catch {
    return null;
  }
}

export function saveProgress(
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null,
  progress: PersistedProgress
): void {
  if (!storage) return;
  // Never persist crisis answers or crisis screen
  if (
    progress.answers.support_sought === 'crisis' ||
    (progress.screen.type === 'exit' && progress.screen.exitKey === 'crisis')
  ) {
    storage.removeItem(STORAGE_KEY);
    return;
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function clearProgress(storage: Pick<Storage, 'removeItem'> | null): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
