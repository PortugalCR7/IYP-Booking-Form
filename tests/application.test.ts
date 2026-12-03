import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRISIS_RESOURCES,
  EXIT_SCREENS,
  QUESTIONS,
  RECOMMENDATIONS,
} from '../src/config/applicationConfig.ts';
import {
  buildApplicationPayload,
  clearTriggerAnswerForExit,
  getPreviousScreen,
  resolveAdvanceTransition,
} from '../src/lib/flow.ts';
import {
  clearProgress,
  loadProgress,
  saveProgress,
  STORAGE_KEY,
} from '../src/lib/storage.ts';
import {
  computeFitTier,
  INITIAL_ANSWERS,
  INITIAL_TRACKING,
  parsePrefillFragment,
  parseTrackingQuery,
  validateEmail,
  validateWhatsApp,
  type ApplicationAnswers,
} from '../src/lib/validation.ts';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    size() {
      return store.size;
    },
  };
}

function makeCompleteAnswers(overrides: Partial<ApplicationAnswers> = {}): ApplicationAnswers {
  return {
    ...INITIAL_ANSWERS,
    current_season: ['crossroads', 'blocked_vision'],
    longing: 'reclamation',
    tried: ['therapy', 'meditation'],
    support_sought: 'initiation',
    commitment: 'ready',
    format_interest: 'cohort',
    first_name: 'Elena',
    email: 'elena@example.com',
    call_platform: 'google_meet',
    whatsapp: '',
    marketing_consent: false,
    investment_stance: 'ready',
    anything_else: 'Looking forward to speaking.',
    ...overrides,
  };
}

test('Exit path: crisis sends nothing, clears storage, never persists, and Go back clears support_sought', () => {
  const storage = createMemoryStorage();
  const answers = makeCompleteAnswers({ support_sought: 'initiation' });
  saveProgress(storage, {
    submission_id: '11111111-1111-4111-8111-111111111111',
    screen: { type: 'question', questionId: 'support_sought' },
    answers,
    tracking: INITIAL_TRACKING,
  });
  assert.equal(storage.size(), 1);

  const crisisAnswers = { ...answers, support_sought: 'crisis' };
  const transition = resolveAdvanceTransition('support_sought', crisisAnswers);
  assert.deepEqual(transition.nextScreen, { type: 'exit', exitKey: 'crisis' });
  assert.equal(transition.submitStatus, null);
  assert.equal(transition.clearStorage, true);

  // Attempting to persist crisis answers must clear storage instead
  saveProgress(storage, {
    submission_id: '11111111-1111-4111-8111-111111111111',
    screen: { type: 'exit', exitKey: 'crisis' },
    answers: crisisAnswers,
    tracking: INITIAL_TRACKING,
  });
  assert.equal(storage.getItem(STORAGE_KEY), null);

  // Even if tampered data existed in storage, loadProgress removes and refuses it
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      submission_id: '11111111-1111-4111-8111-111111111111',
      screen: { type: 'question', questionId: 'support_sought' },
      answers: crisisAnswers,
      tracking: INITIAL_TRACKING,
    })
  );
  assert.equal(loadProgress(storage), null);
  assert.equal(storage.getItem(STORAGE_KEY), null);

  // Go back returns to Q4 with support_sought cleared
  assert.deepEqual(getPreviousScreen({ type: 'exit', exitKey: 'crisis' }), {
    type: 'question',
    questionId: 'support_sought',
  });
  const resetAnswers = clearTriggerAnswerForExit(crisisAnswers, 'crisis');
  assert.equal(resetAnswers.support_sought, '');

  // Crisis resources include tel:988, sms:988, 741741, 686868, findahelpline.com
  const allHrefs = CRISIS_RESOURCES.flatMap((r) => r.segments.map((s) => s.href).filter(Boolean));
  assert.ok(allHrefs.includes('tel:988'));
  assert.ok(allHrefs.includes('sms:988'));
  assert.ok(allHrefs.some((h) => h?.startsWith('sms:741741')));
  assert.ok(allHrefs.some((h) => h?.startsWith('sms:686868')));
  assert.ok(allHrefs.includes('https://findahelpline.com'));
});

test('Exit path: therapy sends nothing, has recommendations, and Go back clears support_sought', () => {
  const answers = makeCompleteAnswers({ support_sought: 'therapy' });
  const transition = resolveAdvanceTransition('support_sought', answers);
  assert.deepEqual(transition.nextScreen, { type: 'exit', exitKey: 'therapy' });
  assert.equal(transition.submitStatus, null);
  assert.equal(RECOMMENDATIONS.therapy.length, 2);

  assert.deepEqual(getPreviousScreen({ type: 'exit', exitKey: 'therapy' }), {
    type: 'question',
    questionId: 'support_sought',
  });
  assert.equal(clearTriggerAnswerForExit(answers, 'therapy').support_sought, '');
});

test('Exit path: quick_fix sends nothing, has empty recommendations, and Go back clears support_sought', () => {
  const answers = makeCompleteAnswers({ support_sought: 'quick_fix' });
  const transition = resolveAdvanceTransition('support_sought', answers);
  assert.deepEqual(transition.nextScreen, { type: 'exit', exitKey: 'quick_fix' });
  assert.equal(transition.submitStatus, null);
  assert.equal(RECOMMENDATIONS.quick_fix.length, 0);

  assert.deepEqual(getPreviousScreen({ type: 'exit', exitKey: 'quick_fix' }), {
    type: 'question',
    questionId: 'support_sought',
  });
  assert.equal(clearTriggerAnswerForExit(answers, 'quick_fix').support_sought, '');
});

test('Exit path: season sends nothing, has empty recommendations, and Go back clears commitment', () => {
  const answers = makeCompleteAnswers({ commitment: 'not_now' });
  const transition = resolveAdvanceTransition('commitment', answers);
  assert.deepEqual(transition.nextScreen, { type: 'exit', exitKey: 'season' });
  assert.equal(transition.submitStatus, null);
  assert.equal(RECOMMENDATIONS.season.length, 0);

  assert.deepEqual(getPreviousScreen({ type: 'exit', exitKey: 'season' }), {
    type: 'question',
    questionId: 'commitment',
  });
  assert.equal(clearTriggerAnswerForExit(answers, 'season').commitment, '');
});

test('Exit path: investment sends exit_investment status and Go back clears investment_stance', () => {
  const answers = makeCompleteAnswers({ investment_stance: 'not_now' });
  const transition = resolveAdvanceTransition('investment_stance', answers);
  assert.deepEqual(transition.nextScreen, { type: 'exit', exitKey: 'investment' });
  assert.equal(transition.submitStatus, 'exit_investment');
  assert.equal(RECOMMENDATIONS.investment.length, 0);

  assert.deepEqual(getPreviousScreen({ type: 'exit', exitKey: 'investment' }), {
    type: 'question',
    questionId: 'investment_stance',
  });
  assert.equal(clearTriggerAnswerForExit(answers, 'investment').investment_stance, '');
  assert.ok(EXIT_SCREENS.investment.title.includes('{first_name}'));
});

test('Submission triggers: Q7 contact_captured, Q8 contact_captured, Q9 application_complete & clears storage', () => {
  const answers = makeCompleteAnswers();

  const q7 = resolveAdvanceTransition('contact', answers);
  assert.equal(q7.submitStatus, 'contact_captured');
  assert.deepEqual(q7.nextScreen, { type: 'question', questionId: 'investment_stance' });

  const q8 = resolveAdvanceTransition('investment_stance', answers);
  assert.equal(q8.submitStatus, 'contact_captured');
  assert.deepEqual(q8.nextScreen, { type: 'question', questionId: 'anything_else' });

  const q9 = resolveAdvanceTransition('anything_else', answers);
  assert.equal(q9.submitStatus, 'application_complete');
  assert.equal(q9.clearStorage, true);
  assert.deepEqual(q9.nextScreen, { type: 'calendar' });

  const storage = createMemoryStorage();
  saveProgress(storage, {
    submission_id: '22222222-2222-4222-8222-222222222222',
    screen: { type: 'question', questionId: 'anything_else' },
    answers,
    tracking: INITIAL_TRACKING,
  });
  clearProgress(storage);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test('WhatsApp validation handles optional vs required and ignores spaces, dashes, and brackets', () => {
  // Optional when empty
  assert.equal(validateWhatsApp('', false).valid, true);
  assert.equal(validateWhatsApp('   ', false).valid, true);

  // Required when platform = whatsapp
  const reqEmpty = validateWhatsApp('', true);
  assert.equal(reqEmpty.valid, false);
  assert.equal(reqEmpty.reason, 'required');

  // Valid formatted numbers (8 to 15 digits after +)
  const formattedUS = validateWhatsApp('+1 (415) 555-0199', true);
  assert.equal(formattedUS.valid, true);
  assert.equal(formattedUS.normalized, '+14155550199');

  const formattedUK = validateWhatsApp('+44 [20] 7946-0958', false);
  assert.equal(formattedUK.valid, true);
  assert.equal(formattedUK.normalized, '+442079460958');

  assert.equal(validateWhatsApp('+12345678', true).valid, true); // 8 digits min
  assert.equal(validateWhatsApp('+123456789012345', true).valid, true); // 15 digits max

  // Invalid cases
  assert.equal(validateWhatsApp('14155550199', false).valid, false); // missing +
  assert.equal(validateWhatsApp('+1234567', false).valid, false); // 7 digits (< 8)
  assert.equal(validateWhatsApp('+1234567890123456', false).valid, false); // 16 digits (> 15)
  assert.equal(validateWhatsApp('+1 415 ABC 0199', false).valid, false); // letters
  assert.equal(validateWhatsApp('++14155550199', false).valid, false); // double +
});

test('URL query parsing and URL fragment prefill validate and enforce length limits', () => {
  const quizQuery = parseTrackingQuery(
    '?source=quiz&quiz_response_id=resp_123&result_direction=reclamation&result_archetype=guide&utm_source=ig&utm_medium=bio&utm_campaign=spring'
  );
  assert.equal(quizQuery.source, 'quiz');
  assert.equal(quizQuery.quiz_response_id, 'resp_123');
  assert.equal(quizQuery.result_direction, 'reclamation');
  assert.equal(quizQuery.result_archetype, 'guide');
  assert.equal(quizQuery.utm_source, 'ig');
  assert.equal(quizQuery.utm_medium, 'bio');
  assert.equal(quizQuery.utm_campaign, 'spring');

  const landingQuery = parseTrackingQuery('?source=landing');
  assert.equal(landingQuery.source, 'landing');

  const unknownSource = parseTrackingQuery('?source=newsletter');
  assert.equal(unknownSource.source, 'direct');

  const emptySource = parseTrackingQuery('');
  assert.equal(emptySource.source, 'direct');

  // Fragment prefill
  const validPrefill = parsePrefillFragment('#first_name=David%20M&email=david%40example.com');
  assert.equal(validPrefill.first_name, 'David M');
  assert.equal(validPrefill.email, 'david@example.com');

  // Invalid email ignored, overly long name truncated to 60 chars
  const longName = 'A'.repeat(90);
  const constrainedPrefill = parsePrefillFragment(`#first_name=${longName}&email=not-an-email`);
  assert.equal(constrainedPrefill.first_name?.length, 60);
  assert.equal(constrainedPrefill.email, undefined);

  // Email validation checks
  assert.equal(validateEmail('user@domain.com'), true);
  assert.equal(validateEmail('bad@'), false);
  assert.equal(validateEmail('no-at-sign.com'), false);
});

test('fit_tier calculation and payload formatting', () => {
  assert.equal(computeFitTier('ready', 'ready'), 'ready');
  assert.equal(computeFitTier('ready', 'payment_plan'), 'ready');
  assert.equal(computeFitTier('ready', 'needs_conversation'), 'explore');
  assert.equal(computeFitTier('make_room', 'ready'), 'explore');
  assert.equal(computeFitTier('ready', ''), 'explore');

  const payload = buildApplicationPayload({
    submissionId: '33333333-3333-4333-8333-333333333333',
    status: 'application_complete',
    timezone: 'America/Los_Angeles',
    answers: makeCompleteAnswers({
      whatsapp: '+1 (512) 555-0142',
      current_season: ['crossroads'],
      current_season_other: 'stale value that must be stripped',
    }),
    tracking: INITIAL_TRACKING,
  });

  assert.equal(payload.form_version, '1');
  assert.equal(payload.fit_tier, 'ready');
  assert.equal(payload.whatsapp, '+15125550142');
  assert.equal(payload.current_season_other, '');
  assert.equal(QUESTIONS.length, 9);
});
