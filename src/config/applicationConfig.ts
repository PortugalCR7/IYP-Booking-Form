// ============================================================================
// TOP-LEVEL CONFIGURATION CONSTANTS
// Fill these in before publishing. Empty strings automatically hide optional
// links or display the prepared fallback state.
// ============================================================================

export const BOOKING_PAGE_URL = '';
export const PRIVACY_URL = '';
export const STAY_CONNECTED_URL = '';
export const CONTACT_EMAIL = '';

export const FORM_VERSION = '1' as const;
export const AUTO_ADVANCE_DELAY_MS = 500;
export const TOTAL_QUESTIONS = 9;

// ============================================================================
// TYPES
// ============================================================================

export type ExitKey = 'crisis' | 'therapy' | 'quick_fix' | 'season' | 'investment';
export type NonCrisisExitKey = Exclude<ExitKey, 'crisis'>;
export type CallPlatform = 'zoom' | 'google_meet' | 'whatsapp';
export type ApplicationStatus = 'contact_captured' | 'exit_investment' | 'application_complete';
export type TrafficSource = 'landing' | 'quiz' | 'direct';
export type FitTier = 'ready' | 'explore';

export interface RecommendationItem {
  name: string;
  url: string;
}

export interface CrisisResourceSegment {
  text: string;
  href?: string;
  external?: boolean;
  ariaLabel?: string;
}

export interface CrisisResourceItem {
  id: string;
  segments: CrisisResourceSegment[];
}

export interface SelectOption {
  label: string;
  value: string;
  description?: string;
  revealsOther?: {
    field: 'current_season_other' | 'tried_other';
    maxLength: number;
  };
  exclusive?: boolean;
  exit?: ExitKey;
}

export type QuestionId =
  | 'current_season'
  | 'longing'
  | 'tried'
  | 'support_sought'
  | 'commitment'
  | 'format_interest'
  | 'contact'
  | 'investment_stance'
  | 'anything_else';

export interface BaseQuestionConfig {
  id: QuestionId;
  stepNumber: number;
  heading: string;
  helper?: string;
  sub?: string;
  counterNote?: string;
  buttonLabel?: string;
}

export interface MultiChoiceQuestionConfig extends BaseQuestionConfig {
  kind: 'multi';
  layout: 'cards' | 'chips';
  required: boolean;
  maxSelections?: number;
  options: SelectOption[];
  otherField?: 'current_season_other' | 'tried_other';
  otherMaxLength?: number;
}

export interface SingleChoiceQuestionConfig extends BaseQuestionConfig {
  kind: 'single';
  required: boolean;
  options: SelectOption[];
}

export interface ContactQuestionConfig extends BaseQuestionConfig {
  kind: 'contact';
  fields: {
    firstNameLabel: string;
    firstNameMaxLength: number;
    emailLabel: string;
    callPlatformLabel: string;
    callPlatformDefault: CallPlatform;
    callPlatformOptions: Array<{ label: string; value: CallPlatform }>;
    whatsappLabel: string;
    consentText: string;
    privacyLinkLabel: string;
    marketingConsentLabel: string;
  };
}

export interface TextareaQuestionConfig extends BaseQuestionConfig {
  kind: 'textarea';
  required: boolean;
  maxLength: number;
  placeholder: string;
}

export type QuestionConfig =
  | MultiChoiceQuestionConfig
  | SingleChoiceQuestionConfig
  | ContactQuestionConfig
  | TextareaQuestionConfig;

export interface ExitScreenConfig {
  key: ExitKey;
  triggerQuestionId: 'support_sought' | 'commitment' | 'investment_stance';
  title: string;
  body: string;
  closingLine?: string;
  isCrisis: boolean;
}

// ============================================================================
// RECOMMENDATIONS (BY NON-CRISIS EXIT)
// ============================================================================

export const RECOMMENDATIONS: Record<NonCrisisExitKey, RecommendationItem[]> = {
  therapy: [
    {
      name: 'Psychology Today therapist directory',
      url: 'https://www.psychologytoday.com/us/therapists',
    },
    {
      name: 'Open Path Collective (lower-cost therapy)',
      url: 'https://openpathcollective.org',
    },
  ],
  quick_fix: [],
  season: [],
  investment: [],
};

// ============================================================================
// CRISIS RESOURCES
// ============================================================================

export const CRISIS_RESOURCES: CrisisResourceItem[] = [
  {
    id: 'us_988',
    segments: [
      { text: 'United States: ' },
      { text: 'call', href: 'tel:988', ariaLabel: 'Call 988' },
      { text: ' or ' },
      { text: 'text', href: 'sms:988', ariaLabel: 'Text 988' },
      { text: ' ' },
      { text: '988', href: 'tel:988', ariaLabel: 'Call 988' },
      { text: ', or chat at ' },
      { text: '988lifeline.org', href: 'https://988lifeline.org', external: true },
    ],
  },
  {
    id: 'us_741741',
    segments: [
      { text: 'United States: ' },
      {
        text: 'text HOME to 741741',
        href: 'sms:741741?&body=HOME',
        ariaLabel: 'Text HOME to 741741',
      },
      { text: ' (Crisis Text Line)' },
    ],
  },
  {
    id: 'ca_686868',
    segments: [
      { text: 'Canada: ' },
      {
        text: 'text HOME to 686868',
        href: 'sms:686868?&body=HOME',
        ariaLabel: 'Text HOME to 686868',
      },
      { text: ' (Crisis Text Line)' },
    ],
  },
  {
    id: 'international',
    segments: [
      { text: 'Anywhere else: ' },
      { text: 'findahelpline.com', href: 'https://findahelpline.com', external: true },
      { text: ' lists free helplines in 130+ countries' },
    ],
  },
];

// ============================================================================
// INTRO COPY
// ============================================================================

export const INTRO_CONFIG = {
  eyebrow: 'FORGING LEGACY · IGNITE YOUR PURPOSE',
  title: 'Meet Your Guide at the Threshold',
  body: "You've heard the call. Answer a few short questions, then choose a time for a free 30-minute conversation with David. No pressure, no obligation.",
  meta: '9 questions · about 2 minutes',
  buttonLabel: 'Begin',
} as const;

// ============================================================================
// QUESTIONS (Q1 - Q9)
// ============================================================================

export const QUESTIONS: QuestionConfig[] = [
  {
    id: 'current_season',
    stepNumber: 1,
    kind: 'multi',
    layout: 'cards',
    required: true,
    maxSelections: 2,
    heading: 'Where are you now?',
    helper: 'Choose up to two.',
    buttonLabel: 'Continue',
    otherField: 'current_season_other',
    otherMaxLength: 100,
    options: [
      {
        label: 'At an existential crossroads or major life transition',
        value: 'crossroads',
      },
      {
        label: 'Successful on paper, yet something is missing',
        value: 'success_unfulfilled',
      },
      {
        label: "Carrying a vision I can't yet break through with",
        value: 'blocked_vision',
      },
      {
        label: 'Ready to turn my experience into mentorship and elderhood',
        value: 'elderhood',
      },
      {
        label: 'Something else',
        value: 'other',
        revealsOther: {
          field: 'current_season_other',
          maxLength: 100,
        },
      },
    ],
  },
  {
    id: 'longing',
    stepNumber: 2,
    kind: 'single',
    required: true,
    heading: 'What is your soul asking for?',
    options: [
      {
        label: 'Descent',
        description: "Go into the shadows, face what's blocking me and recover lost power",
        value: 'descent',
      },
      {
        label: 'Reclamation',
        description: "Reconnect with my genius, my gifts and what I've forgotten",
        value: 'reclamation',
      },
      {
        label: 'Devotion',
        description: 'Bring my purpose into the world with clarity and structure',
        value: 'devotion',
      },
      {
        label: "I'm not certain",
        description: "We'll listen for it together",
        value: 'unsure',
      },
    ],
  },
  {
    id: 'tried',
    stepNumber: 3,
    kind: 'multi',
    layout: 'chips',
    required: true,
    heading: 'What paths have you already walked?',
    helper: 'Choose all that apply.',
    buttonLabel: 'Continue',
    otherField: 'tried_other',
    otherMaxLength: 100,
    options: [
      { label: 'Therapy', value: 'therapy' },
      { label: 'Coaching', value: 'coaching' },
      { label: 'Somatic or body-based work', value: 'somatic' },
      { label: 'Breathwork', value: 'breathwork' },
      { label: 'Meditation', value: 'meditation' },
      { label: 'Yoga', value: 'yoga' },
      { label: 'Inner-child work', value: 'inner_child' },
      { label: 'Shadow work', value: 'shadow_work' },
      { label: 'Ayahuasca', value: 'ayahuasca' },
      { label: 'Other plant medicines or psychedelics', value: 'plant_medicine' },
      { label: 'Sacred sexuality or tantra', value: 'sacred_sexuality' },
      { label: 'Vision quest or nature-based initiation', value: 'vision_quest' },
      { label: 'Ceremony and ritual', value: 'ceremony' },
      { label: 'Retreats', value: 'retreats' },
      { label: "Men's, women's or community circles", value: 'circles' },
      { label: 'Energy healing', value: 'energy_healing' },
      { label: 'Spiritual or religious practice', value: 'spiritual_practice' },
      { label: 'Books, courses and podcasts', value: 'self_study' },
      {
        label: 'Something else',
        value: 'other',
        revealsOther: {
          field: 'tried_other',
          maxLength: 100,
        },
      },
      {
        label: 'This is my first real step',
        value: 'first_step',
        exclusive: true,
      },
    ],
  },
  {
    id: 'support_sought',
    stepNumber: 4,
    kind: 'single',
    required: true,
    heading: 'What kind of support are you reaching for?',
    helper: "Ignite Your Purpose is a guided initiation. It isn't therapy or crisis care.",
    options: [
      {
        label: 'A guided initiation: deep work over months',
        value: 'initiation',
      },
      {
        label: "Initiation alongside the therapy I'm already doing",
        value: 'initiation_with_therapy',
      },
      {
        label: "I'm not sure yet, and I want to talk it through",
        value: 'unsure',
      },
      {
        label: 'Therapy or clinical care for a mental health concern',
        value: 'therapy',
        exit: 'therapy',
      },
      {
        label: 'A quick answer to one specific problem',
        value: 'quick_fix',
        exit: 'quick_fix',
      },
      {
        label: "I'm in crisis and need support right now",
        value: 'crisis',
        exit: 'crisis',
      },
    ],
  },
  {
    id: 'commitment',
    stepNumber: 5,
    kind: 'single',
    required: true,
    counterNote: 'Halfway to the threshold.',
    heading: 'Ignite Your Purpose asks six months of you, around 4–8 hours a week. Can you give it that?',
    options: [
      {
        label: "Yes. I'm ready to devote that",
        value: 'ready',
      },
      {
        label: "I'd make room, and I want to talk it through",
        value: 'make_room',
      },
      {
        label: 'Not in this season',
        value: 'not_now',
        exit: 'season',
      },
    ],
  },
  {
    id: 'format_interest',
    stepNumber: 6,
    kind: 'single',
    required: true,
    heading: 'How do you feel called to walk it?',
    options: [
      {
        label: 'Group Cohort',
        description: 'The same one-to-one sessions, plus walking with others. Next date to be announced.',
        value: 'cohort',
      },
      {
        label: 'One-on-One Guided Journey',
        description: 'You and your guide',
        value: 'one_to_one',
      },
      {
        label: 'Help me choose',
        description: "We'll sense it together",
        value: 'unsure',
      },
    ],
  },
  {
    id: 'contact',
    stepNumber: 7,
    kind: 'contact',
    heading: 'Where can we reach you?',
    buttonLabel: 'Continue',
    fields: {
      firstNameLabel: 'First name',
      firstNameMaxLength: 60,
      emailLabel: 'Email',
      callPlatformLabel: 'How would you like to meet?',
      callPlatformDefault: 'google_meet',
      callPlatformOptions: [
        { label: 'Zoom', value: 'zoom' },
        { label: 'Google Meet', value: 'google_meet' },
        { label: 'WhatsApp', value: 'whatsapp' },
      ],
      whatsappLabel: 'WhatsApp number (with country code)',
      consentText:
        'By continuing, you agree that we may save your answers and time zone and contact you by email or WhatsApp about your application and call.',
      privacyLinkLabel: 'Privacy notice',
      marketingConsentLabel: 'Also send me occasional reflections and cohort dates.',
    },
  },
  {
    id: 'investment_stance',
    stepNumber: 8,
    kind: 'single',
    required: true,
    heading:
      'You, the people around you, your community and the world have waited long enough for you to invest in yourself this way.',
    sub: "If you're willing to devote yourself, I'm willing to work with you. Ignite Your Purpose is a significant investment. Where do you stand?",
    options: [
      {
        label: "I'm ready to devote myself and invest",
        value: 'ready',
      },
      {
        label: "I'm devoted, and a payment plan would help me say yes",
        value: 'payment_plan',
      },
      {
        label: "I'm willing, and I need to feel the full picture first",
        value: 'needs_conversation',
      },
      {
        label: "I can't invest in this season",
        value: 'not_now',
        exit: 'investment',
      },
    ],
  },
  {
    id: 'anything_else',
    stepNumber: 9,
    kind: 'textarea',
    required: false,
    maxLength: 500,
    counterNote: 'One last thing.',
    heading: "Is there anything else you'd like us to know before our call?",
    placeholder: 'A line or two is plenty.',
    buttonLabel: 'Send & choose my time',
  },
];

// ============================================================================
// EXIT SCREENS
// ============================================================================

export const EXIT_SCREENS: Record<ExitKey, ExitScreenConfig> = {
  crisis: {
    key: 'crisis',
    triggerQuestionId: 'support_sought',
    title: 'Your safety comes first',
    body: "You matter more than any form or any call. If you're in immediate danger, contact your local emergency services now. Free, confidential support is also available at any hour:",
    closingLine: "When you're on steadier ground, the door remains.",
    isCrisis: true,
  },
  therapy: {
    key: 'therapy',
    triggerQuestionId: 'support_sought',
    title: 'You deserve the right kind of care',
    body: "Initiation isn't therapy, though it can walk beside it. A licensed clinician is the right first step. When it feels right, come back to us.",
    isCrisis: false,
  },
  quick_fix: {
    key: 'quick_fix',
    triggerQuestionId: 'support_sought',
    title: 'This path moves slowly, on purpose',
    body: "Initiation isn't a fast answer. It's six months of deep, guided work. If that begins to call you, we're here.",
    isCrisis: false,
  },
  season: {
    key: 'season',
    triggerQuestionId: 'commitment',
    title: 'Honour your season',
    body: 'This work asks for real room in your life. When you can give it that, the threshold will be here.',
    isCrisis: false,
  },
  investment: {
    key: 'investment',
    triggerQuestionId: 'investment_stance',
    title: 'Thank you for your honesty, {first_name}',
    body: "The timing matters. We'll keep your answers, and you're welcome to return when the season shifts.",
    isCrisis: false,
  },
};

export const EXIT_UI_COPY = {
  goBackButton: 'Go back',
  stayConnectedButton: 'Stay connected',
  recommendationsQuestion: 'Would you like a few suggestions for where to turn next?',
  recommendationsYes: 'Yes, please',
  recommendationsNo: 'No, thank you',
  recommendationsHeading: 'Others who may help',
} as const;

// ============================================================================
// CALENDAR SCREEN
// ============================================================================

export const CALENDAR_CONFIG = {
  titleTemplate: 'Your call has been heard, {first_name}.',
  body: "One step remains. Choose your time below. Your call isn't booked until you pick a slot.",
  hintTemplate: 'Times should appear in your time zone. Please book with the same email: {email}.',
  platformHints: {
    zoom: 'David will send your Zoom link.',
    whatsapp: 'David will call you on WhatsApp at your chosen time.',
    google_meet: 'Your Google Meet link arrives with the invite.',
  } satisfies Record<CallPlatform, string>,
  iframeTitle: 'Choose your call time',
  fallbackCalendarNotLoading: 'Calendar not loading? Open it in a new tab.',
  fallbackNoTimeWorks: 'No time works? Write to David',
  closingNote: 'Once booked, watch your inbox for the invitation. Come as you are.',
  emptyBookingUrlNotice: 'The calendar is being prepared.',
  saveErrorMessage: "We couldn't save your answers.",
  saveErrorRetry: 'Retry',
} as const;

// ============================================================================
// NAVIGATION & VALIDATION UI COPY
// ============================================================================

export const UI_COPY = {
  backButton: 'Back',
  continueButton: 'Continue',
  counterTemplate: '{current} of {total}',
  validation: {
    firstNameRequired: 'Please enter your first name.',
    firstNameMaxLength: 'Please keep your first name under 60 characters.',
    emailRequired: 'Please enter your email address.',
    emailInvalid: 'Please enter a valid email address.',
    whatsappRequired: 'Please enter your WhatsApp number with country code.',
    whatsappInvalid: 'Include + followed by 8 to 15 digits.',
    otherRequired: 'Please share a few words.',
    maxLengthReached: 'Maximum length reached.',
  },
} as const;

// ============================================================================
// ALLOWED ENUM VALUE SETS (DERIVED FROM CONFIG FOR SHARED CLIENT/SERVER USE)
// ============================================================================

export const ALLOWED_VALUES = {
  current_season: (QUESTIONS[0] as MultiChoiceQuestionConfig).options.map((o) => o.value),
  longing: (QUESTIONS[1] as SingleChoiceQuestionConfig).options.map((o) => o.value),
  tried: (QUESTIONS[2] as MultiChoiceQuestionConfig).options.map((o) => o.value),
  support_sought: (QUESTIONS[3] as SingleChoiceQuestionConfig).options
    .map((o) => o.value)
    .filter((v) => v !== 'crisis'),
  commitment: (QUESTIONS[4] as SingleChoiceQuestionConfig).options.map((o) => o.value),
  format_interest: (QUESTIONS[5] as SingleChoiceQuestionConfig).options.map((o) => o.value),
  call_platform: ['zoom', 'google_meet', 'whatsapp'] as CallPlatform[],
  investment_stance: (QUESTIONS[7] as SingleChoiceQuestionConfig).options.map((o) => o.value),
  source: ['landing', 'quiz', 'direct'] as TrafficSource[],
  status: ['contact_captured', 'exit_investment', 'application_complete'] as ApplicationStatus[],
  fit_tier: ['ready', 'explore'] as FitTier[],
} as const;
