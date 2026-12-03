import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  QUESTIONS,
  type ApplicationStatus,
  type CallPlatform,
  type QuestionId,
} from './config/applicationConfig.ts';
import { CalendarScreen } from './components/CalendarScreen.tsx';
import { ContactQuestion } from './components/ContactQuestion.tsx';
import { ExitScreen } from './components/ExitScreen.tsx';
import { IntroScreen } from './components/IntroScreen.tsx';
import { LivingBackdrop, type BackdropMode } from './components/LivingBackdrop.tsx';
import { MultiSelectQuestion } from './components/MultiSelectQuestion.tsx';
import { ProgressHeader, TopProgressHairline } from './components/ProgressHeader.tsx';
import { SingleSelectQuestion } from './components/SingleSelectQuestion.tsx';
import { StepShell } from './components/StepShell.tsx';
import { TextareaQuestion } from './components/TextareaQuestion.tsx';
import { ThresholdArches } from './components/ThresholdArches.tsx';
import { submitApplicationWithRetry } from './lib/api.ts';
import {
  buildApplicationPayload,
  clearTriggerAnswerForExit,
  getPreviousScreen,
  getQuestionById,
  resolveAdvanceTransition,
} from './lib/flow.ts';
import {
  clearProgress,
  generateSubmissionId,
  loadProgress,
  saveProgress,
  type ScreenState,
} from './lib/storage.ts';
import { useRuntimeConfig } from './lib/runtimeConfig.ts';
import {
  INITIAL_ANSWERS,
  parsePrefillFragment,
  parseTrackingQuery,
  type ApplicationAnswers,
  type ApplicationPayload,
  type TrackingMetadata,
} from './lib/validation.ts';

interface InitialBootstrap {
  submissionId: string;
  screen: ScreenState;
  answers: ApplicationAnswers;
  tracking: TrackingMetadata;
  timezone: string;
}

function bootstrapState(): InitialBootstrap {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  const saved = loadProgress(storage);

  const search = typeof window !== 'undefined' ? window.location.search : '';
  const hash = typeof window !== 'undefined' ? window.location.hash : '';

  const queryTracking = parseTrackingQuery(search);
  const prefill = parsePrefillFragment(hash);

  const hasQueryTracking =
    queryTracking.source !== 'direct' ||
    Boolean(
      queryTracking.quiz_response_id ||
        queryTracking.result_direction ||
        queryTracking.result_archetype ||
        queryTracking.utm_source ||
        queryTracking.utm_medium ||
        queryTracking.utm_campaign
    );

  const tracking: TrackingMetadata = hasQueryTracking
    ? {
        source: queryTracking.source,
        quiz_response_id: queryTracking.quiz_response_id || saved?.tracking.quiz_response_id || '',
        result_direction: queryTracking.result_direction || saved?.tracking.result_direction || '',
        result_archetype: queryTracking.result_archetype || saved?.tracking.result_archetype || '',
        utm_source: queryTracking.utm_source || saved?.tracking.utm_source || '',
        utm_medium: queryTracking.utm_medium || saved?.tracking.utm_medium || '',
        utm_campaign: queryTracking.utm_campaign || saved?.tracking.utm_campaign || '',
      }
    : (saved?.tracking ?? queryTracking);

  const answers: ApplicationAnswers = {
    ...(saved?.answers ?? INITIAL_ANSWERS),
    ...(prefill.first_name ? { first_name: prefill.first_name } : {}),
    ...(prefill.email ? { email: prefill.email } : {}),
  };

  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }

  return {
    submissionId: saved?.submission_id ?? generateSubmissionId(),
    screen: saved?.screen ?? { type: 'intro' },
    answers,
    tracking,
    timezone,
  };
}

function getStepIndex(screen: ScreenState): number {
  if (screen.type === 'intro') return 0;
  if (screen.type === 'question') {
    return getQuestionById(screen.questionId).stepNumber;
  }
  if (screen.type === 'exit') return 10;
  return 11;
}

function getStepKey(screen: ScreenState): string {
  if (screen.type === 'question') return `question-${screen.questionId}`;
  if (screen.type === 'exit') return `exit-${screen.exitKey}`;
  return screen.type;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export default function App() {
  const [initial] = useState<InitialBootstrap>(bootstrapState);
  const [submissionId] = useState<string>(initial.submissionId);
  const [screen, setScreen] = useState<ScreenState>(initial.screen);
  const [answers, setAnswers] = useState<ApplicationAnswers>(initial.answers);
  const [tracking] = useState<TrackingMetadata>(initial.tracking);
  const [timezone] = useState<string>(initial.timezone);
  const [honeypotWebsite, setHoneypotWebsite] = useState<string>('');
  const [hasNavigated, setHasNavigated] = useState<boolean>(false);

  // Portal doorway transition when stepping from Q9 into Calendar
  const [portalState, setPortalState] = useState<'idle' | 'entering' | 'opening'>('idle');
  const portalTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  // Final save status for CalendarScreen retry banner
  const [finalSaveError, setFinalSaveError] = useState<boolean>(false);
  const [retryingSave, setRetryingSave] = useState<boolean>(false);
  const lastFinalPayloadRef = useRef<ApplicationPayload | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const runtimeConfig = useRuntimeConfig(screen.type === 'calendar');

  // Strip URL fragment after reading prefill so personal data never remains in the URL
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const cleanUrl = `${window.location.pathname}${window.location.search}`;
      window.history.replaceState(null, '', cleanUrl);
    }
    return () => {
      for (const t of portalTimersRef.current) clearTimeout(t);
    };
  }, []);

  // Persist progress to localStorage (clear on calendar or crisis; never persist crisis)
  useEffect(() => {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    if (
      screen.type === 'calendar' ||
      (screen.type === 'exit' && screen.exitKey === 'crisis') ||
      answers.support_sought === 'crisis'
    ) {
      clearProgress(storage);
      return;
    }

    saveProgress(storage, {
      submission_id: submissionId,
      screen,
      answers,
      tracking,
    });
  }, [submissionId, screen, answers, tracking]);

  const scrollToTop = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const dispatchSubmission = useCallback(
    (status: ApplicationStatus, currentAnswers: ApplicationAnswers) => {
      const payload = buildApplicationPayload({
        submissionId,
        status,
        timezone,
        answers: currentAnswers,
        tracking,
      });

      if (status === 'application_complete') {
        lastFinalPayloadRef.current = payload;
        setFinalSaveError(false);
        void submitApplicationWithRetry(payload, honeypotWebsite).then((result) => {
          if (!result.ok) {
            setFinalSaveError(true);
          }
        });
      } else {
        void submitApplicationWithRetry(payload, honeypotWebsite);
      }
    },
    [submissionId, timezone, tracking, honeypotWebsite]
  );

  const handleRetryFinalSave = useCallback(async () => {
    const payload =
      lastFinalPayloadRef.current ??
      buildApplicationPayload({
        submissionId,
        status: 'application_complete',
        timezone,
        answers,
        tracking,
      });

    setRetryingSave(true);
    const result = await submitApplicationWithRetry(payload, honeypotWebsite);
    setRetryingSave(false);
    setFinalSaveError(!result.ok);
  }, [submissionId, timezone, answers, tracking, honeypotWebsite]);

  const handleBegin = useCallback(() => {
    setHasNavigated(true);
    setScreen({ type: 'question', questionId: QUESTIONS[0].id });
    scrollToTop();
  }, [scrollToTop]);

  const handleBack = useCallback(() => {
    setHasNavigated(true);
    if (screen.type === 'exit') {
      const exitKey = screen.exitKey;
      setAnswers((prev) => clearTriggerAnswerForExit(prev, exitKey));
    }
    setScreen((prev) => getPreviousScreen(prev));
    scrollToTop();
  }, [screen, scrollToTop]);

  const handleAdvanceFromQuestion = useCallback(
    (questionId: QuestionId, updatedAnswers: ApplicationAnswers) => {
      const transition = resolveAdvanceTransition(questionId, updatedAnswers);
      setHasNavigated(true);

      if (transition.clearStorage && typeof window !== 'undefined') {
        clearProgress(window.localStorage);
      }

      if (transition.submitStatus) {
        dispatchSubmission(transition.submitStatus, updatedAnswers);
      }

      // Stepping through the returning Threshold arches when entering Calendar
      if (transition.nextScreen.type === 'calendar' && !prefersReducedMotion) {
        for (const t of portalTimersRef.current) clearTimeout(t);
        portalTimersRef.current = [];
        setPortalState('entering');

        const openTimer = setTimeout(() => {
          setPortalState('opening');
          setScreen(transition.nextScreen);
          scrollToTop();
        }, 280);

        const doneTimer = setTimeout(() => {
          setPortalState('idle');
        }, 780);

        portalTimersRef.current = [openTimer, doneTimer];
        return;
      }

      setScreen(transition.nextScreen);
      scrollToTop();
    },
    [dispatchSubmission, prefersReducedMotion, scrollToTop]
  );

  const handleSingleSelectChange = useCallback((questionId: QuestionId, val: string) => {
    if (questionId === 'support_sought' && val === 'crisis' && typeof window !== 'undefined') {
      clearProgress(window.localStorage);
    }
    setAnswers((prev) => ({
      ...prev,
      [questionId]: val,
    }));
  }, []);

  const handleSingleSelectAdvance = useCallback(
    (questionId: QuestionId, val: string) => {
      const updated: ApplicationAnswers = {
        ...answers,
        [questionId]: val,
      };
      setAnswers(updated);
      handleAdvanceFromQuestion(questionId, updated);
    },
    [answers, handleAdvanceFromQuestion]
  );

  const stepKey = getStepKey(screen);
  const stepIndex = getStepIndex(screen);
  const currentQuestion = screen.type === 'question' ? getQuestionById(screen.questionId) : null;
  const isCrisisExit = screen.type === 'exit' && screen.exitKey === 'crisis';

  const backdropMode: BackdropMode = isCrisisExit
    ? 'still'
    : screen.type === 'exit'
      ? 'calm'
      : 'ambient';

  return (
    <>
      <LivingBackdrop mode={backdropMode} />

      {currentQuestion ? <TopProgressHairline stepNumber={currentQuestion.stepNumber} /> : null}

      {/* Returning Threshold doorway portal overlay between Q9 and Calendar */}
      <AnimatePresence>
        {portalState !== 'idle' ? (
          <motion.div
            aria-hidden="true"
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: portalState === 'opening' ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
          >
            <ThresholdArches
              opening={portalState === 'opening'}
              interactive={false}
              className="w-[260px] h-[340px] sm:w-[360px] sm:h-[460px]"
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className="min-h-[100dvh] w-full flex flex-col justify-start sm:justify-center px-4 py-8 sm:py-14 overflow-x-clip">
        {screen.type === 'intro' ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key="intro-hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
              className="w-full"
            >
              <IntroScreen onBegin={handleBegin} focusHeading={hasNavigated} />
            </motion.div>
          </AnimatePresence>
        ) : screen.type === 'calendar' ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key="calendar"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 16 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, filter: 'blur(8px)' }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.25, ease: 'linear' }
                  : { duration: 0.46, ease: EASE_EDITORIAL }
              }
              className="w-full"
            >
              <CalendarScreen
                firstName={answers.first_name}
                email={answers.email}
                callPlatform={answers.call_platform}
                saveError={finalSaveError}
                retrying={retryingSave}
                onRetrySave={handleRetryFinalSave}
                onBack={handleBack}
                bookingPageUrl={runtimeConfig.bookingPageUrl}
                bookingEmbedUrl={runtimeConfig.bookingEmbedUrl}
                contactEmail={runtimeConfig.contactEmail}
                configLoaded={runtimeConfig.loaded}
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <StepShell
            stepKey={stepKey}
            stepIndex={stepIndex}
            showGhosts={screen.type === 'question'}
            calmBorder={screen.type === 'exit'}
            isCrisis={isCrisisExit}
            stepNumber={currentQuestion?.stepNumber}
          >
            {screen.type === 'exit' ? (
              <ExitScreen
                exitKey={screen.exitKey}
                firstName={answers.first_name}
                onGoBack={handleBack}
                stayConnectedUrl={runtimeConfig.stayConnectedUrl}
              />
            ) : null}

            {currentQuestion ? (
              <>
                <ProgressHeader
                  stepNumber={currentQuestion.stepNumber}
                  counterNote={currentQuestion.counterNote}
                  onBack={handleBack}
                />

                {currentQuestion.kind === 'multi' ? (
                  <MultiSelectQuestion
                    key={currentQuestion.id}
                    question={currentQuestion}
                    selectedValues={
                      currentQuestion.id === 'current_season'
                        ? answers.current_season
                        : answers.tried
                    }
                    otherValue={
                      currentQuestion.id === 'current_season'
                        ? answers.current_season_other
                        : answers.tried_other
                    }
                    onChangeSelection={(nextValues, nextOther) => {
                      setAnswers((prev) =>
                        currentQuestion.id === 'current_season'
                          ? {
                              ...prev,
                              current_season: nextValues,
                              current_season_other: nextOther,
                            }
                          : { ...prev, tried: nextValues, tried_other: nextOther }
                      );
                    }}
                    onChangeOther={(nextOther) => {
                      setAnswers((prev) =>
                        currentQuestion.id === 'current_season'
                          ? { ...prev, current_season_other: nextOther }
                          : { ...prev, tried_other: nextOther }
                      );
                    }}
                    onContinue={() => handleAdvanceFromQuestion(currentQuestion.id, answers)}
                  />
                ) : null}

                {currentQuestion.kind === 'single' ? (
                  <SingleSelectQuestion
                    key={currentQuestion.id}
                    question={currentQuestion}
                    value={String(answers[currentQuestion.id as keyof ApplicationAnswers] ?? '')}
                    onSelect={(val) => handleSingleSelectChange(currentQuestion.id, val)}
                    onAdvance={(val) => handleSingleSelectAdvance(currentQuestion.id, val)}
                  />
                ) : null}

                {currentQuestion.kind === 'contact' ? (
                  <ContactQuestion
                    key={currentQuestion.id}
                    question={currentQuestion}
                    firstName={answers.first_name}
                    email={answers.email}
                    callPlatform={answers.call_platform}
                    whatsapp={answers.whatsapp}
                    marketingConsent={answers.marketing_consent}
                    honeypotWebsite={honeypotWebsite}
                    onChangeFirstName={(val) =>
                      setAnswers((prev) => ({ ...prev, first_name: val }))
                    }
                    onChangeEmail={(val) => setAnswers((prev) => ({ ...prev, email: val }))}
                    onChangeCallPlatform={(val: CallPlatform) =>
                      setAnswers((prev) => ({ ...prev, call_platform: val }))
                    }
                    onChangeWhatsapp={(val) => setAnswers((prev) => ({ ...prev, whatsapp: val }))}
                    onChangeMarketingConsent={(val) =>
                      setAnswers((prev) => ({ ...prev, marketing_consent: val }))
                    }
                    onChangeHoneypotWebsite={setHoneypotWebsite}
                    onContinue={() => handleAdvanceFromQuestion('contact', answers)}
                    privacyUrl={runtimeConfig.privacyUrl}
                  />
                ) : null}

                {currentQuestion.kind === 'textarea' ? (
                  <TextareaQuestion
                    key={currentQuestion.id}
                    question={currentQuestion}
                    value={answers.anything_else}
                    onChange={(val) => setAnswers((prev) => ({ ...prev, anything_else: val }))}
                    onSubmit={() => handleAdvanceFromQuestion('anything_else', answers)}
                  />
                ) : null}
              </>
            ) : null}
          </StepShell>
        )}
      </main>
    </>
  );
}
