import {
  EXIT_SCREENS,
  FORM_VERSION,
  QUESTIONS,
  type ApplicationStatus,
  type ExitKey,
  type QuestionConfig,
  type QuestionId,
  type SingleChoiceQuestionConfig,
} from '../config/applicationConfig.ts';
import { type ScreenState } from './storage.ts';
import {
  computeFitTier,
  normalizeWhatsApp,
  sanitizeMultiline,
  sanitizeSingleLine,
  FIELD_LIMITS,
  type ApplicationAnswers,
  type ApplicationPayload,
  type TrackingMetadata,
} from './validation.ts';

export function getQuestionById(id: QuestionId): QuestionConfig {
  const found = QUESTIONS.find((q) => q.id === id);
  if (!found) {
    throw new Error(`Unknown question id: ${id}`);
  }
  return found;
}

export function getNextQuestionId(currentId: QuestionId): QuestionId | null {
  const idx = QUESTIONS.findIndex((q) => q.id === currentId);
  if (idx === -1 || idx >= QUESTIONS.length - 1) return null;
  return QUESTIONS[idx + 1].id;
}

export function getPreviousScreen(screen: ScreenState): ScreenState {
  if (screen.type === 'intro') return { type: 'intro' };
  if (screen.type === 'calendar') return { type: 'question', questionId: 'anything_else' };
  if (screen.type === 'exit') {
    return { type: 'question', questionId: EXIT_SCREENS[screen.exitKey].triggerQuestionId };
  }
  const idx = QUESTIONS.findIndex((q) => q.id === screen.questionId);
  if (idx <= 0) return { type: 'intro' };
  return { type: 'question', questionId: QUESTIONS[idx - 1].id };
}

export function resolveExitForSingleSelect(
  questionId: QuestionId,
  selectedValue: string
): ExitKey | null {
  const q = getQuestionById(questionId);
  if (q.kind !== 'single') return null;
  const opt = (q as SingleChoiceQuestionConfig).options.find((o) => o.value === selectedValue);
  return opt?.exit ?? null;
}

export interface AdvanceTransition {
  nextScreen: ScreenState;
  submitStatus: ApplicationStatus | null;
  clearStorage: boolean;
}

export function resolveAdvanceTransition(
  questionId: QuestionId,
  answers: ApplicationAnswers
): AdvanceTransition {
  const question = getQuestionById(questionId);

  if (question.kind === 'single') {
    const selectedValue = String(answers[questionId as keyof ApplicationAnswers] ?? '');
    const exitKey = resolveExitForSingleSelect(questionId, selectedValue);
    if (exitKey) {
      return {
        nextScreen: { type: 'exit', exitKey },
        submitStatus: exitKey === 'investment' ? 'exit_investment' : null,
        clearStorage: exitKey === 'crisis',
      };
    }

    const nextQ = getNextQuestionId(questionId);
    const submitStatus: ApplicationStatus | null =
      questionId === 'investment_stance' ? 'contact_captured' : null;

    return {
      nextScreen: nextQ ? { type: 'question', questionId: nextQ } : { type: 'calendar' },
      submitStatus,
      clearStorage: false,
    };
  }

  if (questionId === 'contact') {
    return {
      nextScreen: { type: 'question', questionId: 'investment_stance' },
      submitStatus: 'contact_captured',
      clearStorage: false,
    };
  }

  if (questionId === 'anything_else') {
    return {
      nextScreen: { type: 'calendar' },
      submitStatus: 'application_complete',
      clearStorage: true,
    };
  }

  const nextQ = getNextQuestionId(questionId);
  return {
    nextScreen: nextQ ? { type: 'question', questionId: nextQ } : { type: 'calendar' },
    submitStatus: null,
    clearStorage: false,
  };
}

export function clearTriggerAnswerForExit(
  answers: ApplicationAnswers,
  exitKey: ExitKey
): ApplicationAnswers {
  const triggerField = EXIT_SCREENS[exitKey].triggerQuestionId;
  return {
    ...answers,
    [triggerField]: '',
  };
}

export function buildApplicationPayload(params: {
  submissionId: string;
  status: ApplicationStatus;
  timezone: string;
  answers: ApplicationAnswers;
  tracking: TrackingMetadata;
}): ApplicationPayload {
  const { submissionId, status, timezone, answers, tracking } = params;
  const normalizedWhatsapp = answers.whatsapp.trim()
    ? normalizeWhatsApp(answers.whatsapp)
    : '';

  return {
    submission_id: submissionId,
    form_version: FORM_VERSION,
    status,
    timezone: sanitizeSingleLine(timezone, FIELD_LIMITS.timezone),
    fit_tier: computeFitTier(answers.commitment, answers.investment_stance),
    source: tracking.source,
    quiz_response_id: tracking.quiz_response_id,
    result_direction: tracking.result_direction,
    result_archetype: tracking.result_archetype,
    utm_source: tracking.utm_source,
    utm_medium: tracking.utm_medium,
    utm_campaign: tracking.utm_campaign,
    current_season: answers.current_season,
    current_season_other: answers.current_season.includes('other')
      ? sanitizeSingleLine(answers.current_season_other, FIELD_LIMITS.current_season_other)
      : '',
    longing: answers.longing,
    tried: answers.tried,
    tried_other: answers.tried.includes('other')
      ? sanitizeSingleLine(answers.tried_other, FIELD_LIMITS.tried_other)
      : '',
    support_sought: answers.support_sought,
    commitment: answers.commitment,
    format_interest: answers.format_interest,
    first_name: sanitizeSingleLine(answers.first_name, FIELD_LIMITS.first_name),
    email: sanitizeSingleLine(answers.email, FIELD_LIMITS.email),
    call_platform: answers.call_platform,
    whatsapp: normalizedWhatsapp,
    marketing_consent: answers.marketing_consent,
    investment_stance: answers.investment_stance,
    anything_else: sanitizeMultiline(answers.anything_else, FIELD_LIMITS.anything_else),
  };
}
