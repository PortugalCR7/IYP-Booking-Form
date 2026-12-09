import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  EXIT_UI_COPY,
  QUESTIONS,
  UI_COPY,
  type ApplicationStatus,
  type CallPlatform,
  type QuestionId,
} from './config/applicationConfig.ts';
import { CalendarScreen } from './components/CalendarScreen.tsx';
import { ContactQuestion } from './components/ContactQuestion.tsx';
import { ExitScreen } from './components/ExitScreen.tsx';
import { FormHeader } from './components/FormHeader.tsx';
import { IntroScreen } from './components/IntroScreen.tsx';
import { MultiSelectQuestion } from './components/MultiSelectQuestion.tsx';
import { SingleSelectQuestion } from './components/SingleSelectQuestion.tsx';
import { TextareaQuestion } from './components/TextareaQuestion.tsx';
import { stepVariants, thresholdVariants } from './lib/motion.ts';
import { useCodexTheme } from './lib/theme.ts';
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

function getStepKey(screen: ScreenState): string {
  if (screen.type === 'question') return `question-${screen.questionId}`;
  if (screen.type === 'exit') return `exit-${screen.exitKey}`;
  return screen.type;
}

export default function App() {
  const [initial] = useState<InitialBootstrap>(bootstrapState);
  const [submissionId] = useState<string>(initial.submissionId);
  const [screen, setScreen] = useState<ScreenState>(initial.screen);
  const [answers, setAnswers] = useState<ApplicationAnswers>(initial.answers);
  const [tracking] = useState<TrackingMetadata>(initial.tracking);
  const [timezone] = useState<string>(initial.timezone);
  const [honeypotWebsite, setHoneypotWebsite] = useState<string>('');
  const [hasNavigated, setHasNavigated] = useState<boolean>(false);

  const [theme, toggleTheme] = useCodexTheme();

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

      setScreen(transition.nextScreen);
      scrollToTop();
    },
    [dispatchSubmission, scrollToTop]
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
  const currentQuestion = screen.type === 'question' ? getQuestionById(screen.questionId) : null;
  const isCrisisExit = screen.type === 'exit' && screen.exitKey === 'crisis';
  const reduced = Boolean(prefersReducedMotion);
  // Crossing into the calendar gets the /discover "ember bloom"; the crisis exit stays still.
  const variants =
    screen.type === 'calendar' ? thresholdVariants(reduced) : stepVariants(reduced || isCrisisExit);

  return (
    <div className="bf" data-screen={screen.type}>
      <FormHeader
        theme={theme}
        onToggleTheme={toggleTheme}
        stepNumber={currentQuestion?.stepNumber}
        backLabel={screen.type === 'exit' ? EXIT_UI_COPY.goBackButton : UI_COPY.backButton}
        onBack={screen.type === 'intro' ? undefined : handleBack}
      />

      <main className="bf-main" data-screen={screen.type}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stepKey}
            className="bf-stage"
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {screen.type === 'intro' ? <IntroScreen onBegin={handleBegin} focusHeading={hasNavigated} /> : null}

            {screen.type === 'calendar' ? (
              <>
                {reduced ? null : (
                  <motion.div
                    className="bf-bloom"
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: [0, 1, 0.6], scale: [0.4, 1.1, 1] }}
                    transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                )}
                <CalendarScreen
                  firstName={answers.first_name}
                  email={answers.email}
                  callPlatform={answers.call_platform}
                  saveError={finalSaveError}
                  retrying={retryingSave}
                  onRetrySave={handleRetryFinalSave}
                  bookingPageUrl={runtimeConfig.bookingPageUrl}
                  bookingEmbedUrl={runtimeConfig.bookingEmbedUrl}
                  contactEmail={runtimeConfig.contactEmail}
                  configLoaded={runtimeConfig.loaded}
                />
              </>
            ) : null}

            {screen.type === 'exit' ? (
              <ExitScreen
                exitKey={screen.exitKey}
                firstName={answers.first_name}
                stayConnectedUrl={runtimeConfig.stayConnectedUrl}
              />
            ) : null}

            {currentQuestion?.kind === 'multi' ? (
              <MultiSelectQuestion
                key={currentQuestion.id}
                question={currentQuestion}
                selectedValues={
                  currentQuestion.id === 'current_season' ? answers.current_season : answers.tried
                }
                otherValue={
                  currentQuestion.id === 'current_season' ? answers.current_season_other : answers.tried_other
                }
                onChangeSelection={(nextValues, nextOther) => {
                  setAnswers((prev) =>
                    currentQuestion.id === 'current_season'
                      ? { ...prev, current_season: nextValues, current_season_other: nextOther }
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

            {currentQuestion?.kind === 'single' ? (
              <SingleSelectQuestion
                key={currentQuestion.id}
                question={currentQuestion}
                value={String(answers[currentQuestion.id as keyof ApplicationAnswers] ?? '')}
                onSelect={(val) => handleSingleSelectChange(currentQuestion.id, val)}
                onAdvance={(val) => handleSingleSelectAdvance(currentQuestion.id, val)}
              />
            ) : null}

            {currentQuestion?.kind === 'contact' ? (
              <ContactQuestion
                key={currentQuestion.id}
                question={currentQuestion}
                firstName={answers.first_name}
                email={answers.email}
                callPlatform={answers.call_platform}
                whatsapp={answers.whatsapp}
                marketingConsent={answers.marketing_consent}
                honeypotWebsite={honeypotWebsite}
                onChangeFirstName={(val) => setAnswers((prev) => ({ ...prev, first_name: val }))}
                onChangeEmail={(val) => setAnswers((prev) => ({ ...prev, email: val }))}
                onChangeCallPlatform={(val: CallPlatform) => setAnswers((prev) => ({ ...prev, call_platform: val }))}
                onChangeWhatsapp={(val) => setAnswers((prev) => ({ ...prev, whatsapp: val }))}
                onChangeMarketingConsent={(val) => setAnswers((prev) => ({ ...prev, marketing_consent: val }))}
                onChangeHoneypotWebsite={setHoneypotWebsite}
                onContinue={() => handleAdvanceFromQuestion('contact', answers)}
                privacyUrl={runtimeConfig.privacyUrl}
              />
            ) : null}

            {currentQuestion?.kind === 'textarea' ? (
              <TextareaQuestion
                key={currentQuestion.id}
                question={currentQuestion}
                value={answers.anything_else}
                onChange={(val) => setAnswers((prev) => ({ ...prev, anything_else: val }))}
                onSubmit={() => handleAdvanceFromQuestion('anything_else', answers)}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
