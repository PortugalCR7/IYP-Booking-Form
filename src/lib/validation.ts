import {
  ALLOWED_VALUES,
  FORM_VERSION,
  type ApplicationStatus,
  type CallPlatform,
  type FitTier,
  type TrafficSource,
} from '../config/applicationConfig.ts';

export interface TrackingMetadata {
  source: TrafficSource;
  quiz_response_id: string;
  result_direction: string;
  result_archetype: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
}

export interface ApplicationAnswers {
  current_season: string[];
  current_season_other: string;
  longing: string;
  tried: string[];
  tried_other: string;
  support_sought: string;
  commitment: string;
  format_interest: string;
  first_name: string;
  email: string;
  call_platform: CallPlatform;
  whatsapp: string;
  marketing_consent: boolean;
  investment_stance: string;
  anything_else: string;
}

export interface ApplicationPayload extends ApplicationAnswers, TrackingMetadata {
  submission_id: string;
  form_version: typeof FORM_VERSION;
  status: ApplicationStatus;
  timezone: string;
  fit_tier: FitTier;
}

export const INITIAL_ANSWERS: ApplicationAnswers = {
  current_season: [],
  current_season_other: '',
  longing: '',
  tried: [],
  tried_other: '',
  support_sought: '',
  commitment: '',
  format_interest: '',
  first_name: '',
  email: '',
  call_platform: 'google_meet',
  whatsapp: '',
  marketing_consent: false,
  investment_stance: '',
  anything_else: '',
};

export const INITIAL_TRACKING: TrackingMetadata = {
  source: 'direct',
  quiz_response_id: '',
  result_direction: '',
  result_archetype: '',
  utm_source: '',
  utm_medium: '',
  utm_campaign: '',
};

export const FIELD_LIMITS = {
  submission_id: 64,
  timezone: 100,
  quiz_response_id: 120,
  result_direction: 120,
  result_archetype: 120,
  utm_source: 120,
  utm_medium: 120,
  utm_campaign: 120,
  current_season_other: 100,
  tried_other: 100,
  first_name: 60,
  email: 254,
  whatsapp: 30,
  anything_else: 500,
} as const;

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SAFE_QUERY_PARAM_RE = /^[a-zA-Z0-9._:@/+ -]*$/;

export function sanitizeSingleLine(value: string, maxLength: number): string {
  return value.replace(CONTROL_CHARS_RE, '').trim().slice(0, maxLength);
}

export function sanitizeMultiline(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function validateEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.email) return false;
  return EMAIL_RE.test(trimmed);
}

export function normalizeWhatsApp(raw: string): string {
  // Ignore spaces, dashes (hyphen, en-dash, em-dash), and brackets (parentheses, square brackets)
  return raw.replace(/[\s\-\u2013\u2014()[\]]/g, '');
}

export function validateWhatsApp(
  raw: string,
  required: boolean
): { valid: boolean; reason?: 'required' | 'invalid'; normalized: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return required
      ? { valid: false, reason: 'required', normalized: '' }
      : { valid: true, normalized: '' };
  }
  const normalized = normalizeWhatsApp(trimmed);
  if (!/^\+\d{8,15}$/.test(normalized)) {
    return { valid: false, reason: 'invalid', normalized };
  }
  return { valid: true, normalized };
}

export function validateFirstName(raw: string): { valid: boolean; reason?: 'required' | 'maxLength' } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, reason: 'required' };
  if (trimmed.length > FIELD_LIMITS.first_name) return { valid: false, reason: 'maxLength' };
  return { valid: true };
}

export function computeFitTier(commitment: string, investmentStance: string): FitTier {
  if (
    commitment === 'ready' &&
    (investmentStance === 'ready' || investmentStance === 'payment_plan')
  ) {
    return 'ready';
  }
  return 'explore';
}

export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeMailtoEmail(raw: string): boolean {
  return validateEmail(raw);
}

/**
 * Ensures Google Appointment Schedule URLs on calendar.google.com include
 * `gv=true` so they render cleanly inside an inline iframe.
 */
export function normalizeGoogleBookingEmbedUrl(raw: string): string {
  if (!isSafeHttpUrl(raw)) return '';
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'calendar.google.com' &&
      parsed.pathname.includes('/calendar/appointments/schedules/')
    ) {
      if (!parsed.searchParams.has('gv')) {
        parsed.searchParams.set('gv', 'true');
      }
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function parseTrackingQuery(search: string): TrackingMetadata {
  const params = new URLSearchParams(search);
  const rawSource = (params.get('source') || '').trim().toLowerCase();
  const source: TrafficSource =
    rawSource === 'landing' || rawSource === 'quiz' ? rawSource : 'direct';

  const cleanParam = (key: keyof Omit<TrackingMetadata, 'source'>): string => {
    const raw = params.get(key);
    if (!raw) return '';
    const cleaned = sanitizeSingleLine(raw, FIELD_LIMITS[key]);
    if (!SAFE_QUERY_PARAM_RE.test(cleaned)) {
      return cleaned.replace(/[^a-zA-Z0-9._:@/+ -]/g, '').slice(0, FIELD_LIMITS[key]);
    }
    return cleaned;
  };

  return {
    source,
    quiz_response_id: cleanParam('quiz_response_id'),
    result_direction: cleanParam('result_direction'),
    result_archetype: cleanParam('result_archetype'),
    utm_source: cleanParam('utm_source'),
    utm_medium: cleanParam('utm_medium'),
    utm_campaign: cleanParam('utm_campaign'),
  };
}

export function parsePrefillFragment(hash: string): { first_name?: string; email?: string } {
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!cleanHash) return {};

  const params = new URLSearchParams(cleanHash);
  const result: { first_name?: string; email?: string } = {};

  const rawFirstName = params.get('first_name');
  if (rawFirstName) {
    const sanitizedName = sanitizeSingleLine(rawFirstName, FIELD_LIMITS.first_name);
    if (sanitizedName.length > 0 && sanitizedName.length <= FIELD_LIMITS.first_name) {
      result.first_name = sanitizedName;
    }
  }

  const rawEmail = params.get('email');
  if (rawEmail) {
    const sanitizedEmail = sanitizeSingleLine(rawEmail, FIELD_LIMITS.email);
    if (validateEmail(sanitizedEmail)) {
      result.email = sanitizedEmail;
    }
  }

  return result;
}

export function interpolateTemplate(
  template: string,
  values: Record<string, string>
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => values[key] ?? '');
}

// ============================================================================
// SERVER-SIDE ALLOW-LIST PAYLOAD VALIDATION
// ============================================================================

const ALLOWED_PAYLOAD_KEYS = new Set<string>([
  'submission_id',
  'form_version',
  'status',
  'timezone',
  'fit_tier',
  'source',
  'quiz_response_id',
  'result_direction',
  'result_archetype',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'current_season',
  'current_season_other',
  'longing',
  'tried',
  'tried_other',
  'support_sought',
  'commitment',
  'format_interest',
  'first_name',
  'email',
  'call_platform',
  'whatsapp',
  'marketing_consent',
  'investment_stance',
  'anything_else',
  'website', // honeypot field allowed on ingress, never forwarded
]);

export type ServerValidationResult =
  | { ok: true; honeypotTriggered: true }
  | { ok: true; honeypotTriggered: false; data: ApplicationPayload }
  | { ok: false; error: string };

export function validateApplicationRequestBody(body: unknown): ServerValidationResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid request body' };
  }

  const record = body as Record<string, unknown>;

  // Strict allow-list check: reject unknown keys
  for (const key of Object.keys(record)) {
    if (!ALLOWED_PAYLOAD_KEYS.has(key)) {
      return { ok: false, error: 'Unexpected field in payload' };
    }
  }

  // Honeypot check: ignore silently if filled
  if (record.website !== undefined) {
    if (typeof record.website !== 'string') {
      return { ok: false, error: 'Invalid field type' };
    }
    if (record.website.trim().length > 0) {
      return { ok: true, honeypotTriggered: true };
    }
  }

  // submission_id
  if (typeof record.submission_id !== 'string' || !isValidUuid(record.submission_id)) {
    return { ok: false, error: 'Invalid submission_id' };
  }

  // form_version
  if (record.form_version !== FORM_VERSION) {
    return { ok: false, error: 'Invalid form_version' };
  }

  // status
  if (
    typeof record.status !== 'string' ||
    !(ALLOWED_VALUES.status as readonly string[]).includes(record.status)
  ) {
    return { ok: false, error: 'Invalid status' };
  }
  const status = record.status as ApplicationStatus;

  // timezone
  if (typeof record.timezone !== 'string' || record.timezone.length > FIELD_LIMITS.timezone) {
    return { ok: false, error: 'Invalid timezone' };
  }
  const timezone = sanitizeSingleLine(record.timezone, FIELD_LIMITS.timezone);

  // source
  if (
    typeof record.source !== 'string' ||
    !(ALLOWED_VALUES.source as readonly string[]).includes(record.source)
  ) {
    return { ok: false, error: 'Invalid source' };
  }
  const source = record.source as TrafficSource;

  // Optional tracking strings
  const validateOptionalTracking = (
    val: unknown,
    maxLen: number
  ): { ok: true; value: string } | { ok: false } => {
    if (val === undefined || val === '') return { ok: true, value: '' };
    if (typeof val !== 'string' || val.length > maxLen) return { ok: false };
    return { ok: true, value: sanitizeSingleLine(val, maxLen) };
  };

  const quizResponseId = validateOptionalTracking(
    record.quiz_response_id,
    FIELD_LIMITS.quiz_response_id
  );
  const resultDirection = validateOptionalTracking(
    record.result_direction,
    FIELD_LIMITS.result_direction
  );
  const resultArchetype = validateOptionalTracking(
    record.result_archetype,
    FIELD_LIMITS.result_archetype
  );
  const utmSource = validateOptionalTracking(record.utm_source, FIELD_LIMITS.utm_source);
  const utmMedium = validateOptionalTracking(record.utm_medium, FIELD_LIMITS.utm_medium);
  const utmCampaign = validateOptionalTracking(record.utm_campaign, FIELD_LIMITS.utm_campaign);

  if (
    !quizResponseId.ok ||
    !resultDirection.ok ||
    !resultArchetype.ok ||
    !utmSource.ok ||
    !utmMedium.ok ||
    !utmCampaign.ok
  ) {
    return { ok: false, error: 'Invalid tracking field' };
  }

  // current_season (array of 1..2 allowed values)
  if (!Array.isArray(record.current_season)) {
    return { ok: false, error: 'Invalid current_season' };
  }
  const seasonSet = new Set<string>();
  for (const item of record.current_season) {
    if (
      typeof item !== 'string' ||
      !(ALLOWED_VALUES.current_season as readonly string[]).includes(item)
    ) {
      return { ok: false, error: 'Invalid current_season option' };
    }
    seasonSet.add(item);
  }
  if (seasonSet.size < 1 || seasonSet.size > 2 || seasonSet.size !== record.current_season.length) {
    return { ok: false, error: 'Invalid current_season count' };
  }
  const currentSeason = Array.from(seasonSet);

  // current_season_other
  if (record.current_season_other !== undefined && typeof record.current_season_other !== 'string') {
    return { ok: false, error: 'Invalid current_season_other' };
  }
  const currentSeasonOther = currentSeason.includes('other')
    ? sanitizeSingleLine(record.current_season_other || '', FIELD_LIMITS.current_season_other)
    : '';
  if (
    typeof record.current_season_other === 'string' &&
    record.current_season_other.length > FIELD_LIMITS.current_season_other
  ) {
    return { ok: false, error: 'current_season_other too long' };
  }
  if (currentSeason.includes('other') && !currentSeasonOther) {
    return { ok: false, error: 'current_season_other required' };
  }

  // longing
  if (
    typeof record.longing !== 'string' ||
    !(ALLOWED_VALUES.longing as readonly string[]).includes(record.longing)
  ) {
    return { ok: false, error: 'Invalid longing' };
  }

  // tried
  if (!Array.isArray(record.tried) || record.tried.length < 1) {
    return { ok: false, error: 'Invalid tried' };
  }
  const triedSet = new Set<string>();
  for (const item of record.tried) {
    if (typeof item !== 'string' || !(ALLOWED_VALUES.tried as readonly string[]).includes(item)) {
      return { ok: false, error: 'Invalid tried option' };
    }
    triedSet.add(item);
  }
  if (triedSet.size !== record.tried.length) {
    return { ok: false, error: 'Duplicate tried options' };
  }
  if (triedSet.has('first_step') && triedSet.size > 1) {
    return { ok: false, error: 'first_step is exclusive' };
  }
  const tried = Array.from(triedSet);

  // tried_other
  if (record.tried_other !== undefined && typeof record.tried_other !== 'string') {
    return { ok: false, error: 'Invalid tried_other' };
  }
  if (
    typeof record.tried_other === 'string' &&
    record.tried_other.length > FIELD_LIMITS.tried_other
  ) {
    return { ok: false, error: 'tried_other too long' };
  }
  const triedOther = tried.includes('other')
    ? sanitizeSingleLine(record.tried_other || '', FIELD_LIMITS.tried_other)
    : '';
  if (tried.includes('other') && !triedOther) {
    return { ok: false, error: 'tried_other required' };
  }

  // support_sought (never allow crisis or non-continuing exits when submitted)
  if (
    typeof record.support_sought !== 'string' ||
    !(ALLOWED_VALUES.support_sought as readonly string[]).includes(record.support_sought)
  ) {
    return { ok: false, error: 'Invalid support_sought' };
  }

  // commitment
  if (
    typeof record.commitment !== 'string' ||
    !(ALLOWED_VALUES.commitment as readonly string[]).includes(record.commitment)
  ) {
    return { ok: false, error: 'Invalid commitment' };
  }

  // format_interest
  if (
    typeof record.format_interest !== 'string' ||
    !(ALLOWED_VALUES.format_interest as readonly string[]).includes(record.format_interest)
  ) {
    return { ok: false, error: 'Invalid format_interest' };
  }

  // first_name
  if (typeof record.first_name !== 'string') {
    return { ok: false, error: 'Invalid first_name' };
  }
  const firstName = sanitizeSingleLine(record.first_name, FIELD_LIMITS.first_name);
  if (!firstName || record.first_name.trim().length > FIELD_LIMITS.first_name) {
    return { ok: false, error: 'Invalid first_name length' };
  }

  // email
  if (typeof record.email !== 'string' || !validateEmail(record.email)) {
    return { ok: false, error: 'Invalid email' };
  }
  const email = sanitizeSingleLine(record.email, FIELD_LIMITS.email);

  // call_platform
  if (
    typeof record.call_platform !== 'string' ||
    !(ALLOWED_VALUES.call_platform as readonly string[]).includes(record.call_platform)
  ) {
    return { ok: false, error: 'Invalid call_platform' };
  }
  const callPlatform = record.call_platform as CallPlatform;

  // whatsapp
  if (record.whatsapp !== undefined && typeof record.whatsapp !== 'string') {
    return { ok: false, error: 'Invalid whatsapp' };
  }
  const rawWhatsapp = record.whatsapp ?? '';
  if (rawWhatsapp.length > FIELD_LIMITS.whatsapp) {
    return { ok: false, error: 'whatsapp too long' };
  }
  const waValidation = validateWhatsApp(rawWhatsapp, callPlatform === 'whatsapp');
  if (!waValidation.valid) {
    return { ok: false, error: 'Invalid whatsapp format' };
  }

  // marketing_consent
  if (typeof record.marketing_consent !== 'boolean') {
    return { ok: false, error: 'Invalid marketing_consent' };
  }

  // investment_stance (optional on Q7 contact_captured, required on exit_investment and application_complete)
  if (record.investment_stance !== undefined && typeof record.investment_stance !== 'string') {
    return { ok: false, error: 'Invalid investment_stance' };
  }
  const investmentStance = record.investment_stance ?? '';
  if (investmentStance !== '') {
    if (!(ALLOWED_VALUES.investment_stance as readonly string[]).includes(investmentStance)) {
      return { ok: false, error: 'Invalid investment_stance option' };
    }
  } else if (status === 'exit_investment' || status === 'application_complete') {
    return { ok: false, error: 'investment_stance required for this status' };
  }
  if (status === 'exit_investment' && investmentStance !== 'not_now') {
    return { ok: false, error: 'exit_investment requires not_now' };
  }

  // anything_else
  if (record.anything_else !== undefined && typeof record.anything_else !== 'string') {
    return { ok: false, error: 'Invalid anything_else' };
  }
  const rawAnythingElse = record.anything_else ?? '';
  if (rawAnythingElse.length > FIELD_LIMITS.anything_else) {
    return { ok: false, error: 'anything_else too long' };
  }
  const anythingElse = sanitizeMultiline(rawAnythingElse, FIELD_LIMITS.anything_else);

  // fit_tier (validate & recompute deterministically)
  const expectedFitTier = computeFitTier(record.commitment, investmentStance);
  if (
    record.fit_tier !== undefined &&
    (typeof record.fit_tier !== 'string' ||
      !(ALLOWED_VALUES.fit_tier as readonly string[]).includes(record.fit_tier))
  ) {
    return { ok: false, error: 'Invalid fit_tier' };
  }

  return {
    ok: true,
    honeypotTriggered: false,
    data: {
      submission_id: record.submission_id,
      form_version: FORM_VERSION,
      status,
      timezone,
      fit_tier: expectedFitTier,
      source,
      quiz_response_id: quizResponseId.value,
      result_direction: resultDirection.value,
      result_archetype: resultArchetype.value,
      utm_source: utmSource.value,
      utm_medium: utmMedium.value,
      utm_campaign: utmCampaign.value,
      current_season: currentSeason,
      current_season_other: currentSeasonOther,
      longing: record.longing,
      tried,
      tried_other: triedOther,
      support_sought: record.support_sought,
      commitment: record.commitment,
      format_interest: record.format_interest,
      first_name: firstName,
      email,
      call_platform: callPlatform,
      whatsapp: waValidation.normalized,
      marketing_consent: record.marketing_consent,
      investment_stance: investmentStance,
      anything_else: anythingElse,
    },
  };
}
