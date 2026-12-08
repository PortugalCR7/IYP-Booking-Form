import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  PRIVACY_URL,
  UI_COPY,
  type CallPlatform,
  type ContactQuestionConfig,
} from '../config/applicationConfig.ts';
import {
  isSafeHttpUrl,
  validateEmail,
  validateFirstName,
  validateWhatsApp,
} from '../lib/validation.ts';
import { AnimatedCheck } from './AnimatedCheck.tsx';
import { EditorialHeading } from './EditorialHeading.tsx';

interface ContactQuestionProps {
  question: ContactQuestionConfig;
  firstName: string;
  email: string;
  callPlatform: CallPlatform;
  whatsapp: string;
  marketingConsent: boolean;
  honeypotWebsite: string;
  onChangeFirstName: (val: string) => void;
  onChangeEmail: (val: string) => void;
  onChangeCallPlatform: (val: CallPlatform) => void;
  onChangeWhatsapp: (val: string) => void;
  onChangeMarketingConsent: (val: boolean) => void;
  onChangeHoneypotWebsite: (val: string) => void;
  onContinue: () => void;
  privacyUrl?: string;
}

interface RippleState {
  optionValue: string;
  x: number;
  y: number;
  id: number;
}

export function ContactQuestion({
  question,
  firstName,
  email,
  callPlatform,
  whatsapp,
  marketingConsent,
  honeypotWebsite,
  onChangeFirstName,
  onChangeEmail,
  onChangeCallPlatform,
  onChangeWhatsapp,
  onChangeMarketingConsent,
  onChangeHoneypotWebsite,
  onContinue,
  privacyUrl,
}: ContactQuestionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [ripple, setRipple] = useState<RippleState | null>(null);
  const [touched, setTouched] = useState({
    firstName: false,
    email: false,
    whatsapp: false,
  });

  useEffect(() => {
    headingRef.current?.focus();
  }, [question.id]);

  const firstNameCheck = validateFirstName(firstName);
  const emailValid = validateEmail(email);
  const whatsappRequired = callPlatform === 'whatsapp';
  const whatsappCheck = validateWhatsApp(whatsapp, whatsappRequired);

  const firstNameError = touched.firstName
    ? firstNameCheck.reason === 'required'
      ? UI_COPY.validation.firstNameRequired
      : firstNameCheck.reason === 'maxLength'
        ? UI_COPY.validation.firstNameMaxLength
        : ''
    : '';

  const emailError = touched.email
    ? !email.trim()
      ? UI_COPY.validation.emailRequired
      : !emailValid
        ? UI_COPY.validation.emailInvalid
        : ''
    : '';

  const whatsappError =
    touched.whatsapp || (whatsapp.trim().length > 0 && !whatsappCheck.valid)
      ? whatsappCheck.reason === 'required'
        ? UI_COPY.validation.whatsappRequired
        : whatsappCheck.reason === 'invalid'
          ? UI_COPY.validation.whatsappInvalid
          : ''
      : '';

  const isFormValid = firstNameCheck.valid && emailValid && whatsappCheck.valid;
  const effectivePrivacyUrl = (privacyUrl ?? PRIVACY_URL).trim();
  const showPrivacyLink = isSafeHttpUrl(effectivePrivacyUrl);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ firstName: true, email: true, whatsapp: true });
    if (!isFormValid) return;
    onContinue();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="pt-4">
      <EditorialHeading
        headingRef={headingRef}
        text={question.heading}
        className="editorial-heading mb-8"
      />

      <div className="flex flex-col gap-7">
        {/* First Name (borderless floating label + thick animated bottom line) */}
        <div>
          <div className="floating-field" data-raised={firstName.length > 0 ? 'true' : 'false'}>
            <input
              id="first_name"
              name="first_name"
              type="text"
              autoComplete="given-name"
              maxLength={question.fields.firstNameMaxLength}
              required
              value={firstName}
              onChange={(e) =>
                onChangeFirstName(e.target.value.slice(0, question.fields.firstNameMaxLength))
              }
              onBlur={() => setTouched((prev) => ({ ...prev, firstName: true }))}
              aria-invalid={Boolean(firstNameError)}
              aria-describedby={firstNameError ? 'first_name-error' : undefined}
              className="floating-input"
            />
            <label htmlFor="first_name" className="floating-label">
              {question.fields.firstNameLabel}
            </label>
            <span aria-hidden="true" className="floating-underline" />
          </div>
          {firstNameError ? (
            <p id="first_name-error" role="alert" className="mt-2 text-sm font-medium text-[var(--form-error)]">
              {firstNameError}
            </p>
          ) : null}
        </div>

        {/* Email */}
        <div>
          <div className="floating-field" data-raised={email.length > 0 ? 'true' : 'false'}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => onChangeEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? 'email-error' : undefined}
              className="floating-input"
            />
            <label htmlFor="email" className="floating-label">
              {question.fields.emailLabel}
            </label>
            <span aria-hidden="true" className="floating-underline" />
          </div>
          {emailError ? (
            <p id="email-error" role="alert" className="mt-2 text-sm font-medium text-[var(--form-error)]">
              {emailError}
            </p>
          ) : null}
        </div>

        {/* Call Platform */}
        <fieldset className="border-0 p-0 m-0 pt-1">
          <legend className="block text-sm font-medium text-[var(--ink-heading)] mb-3">
            {question.fields.callPlatformLabel}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {question.fields.callPlatformOptions.map((option) => {
              const isSelected = callPlatform === option.value;
              const inputId = `call_platform-${option.value}`;
              const activeRipple =
                ripple && ripple.optionValue === option.value ? ripple : null;
              return (
                <label
                  key={option.value}
                  htmlFor={inputId}
                  data-selected={isSelected ? 'true' : 'false'}
                  onPointerDown={(e) => {
                    if (prefersReducedMotion) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setRipple({
                      optionValue: option.value,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                      id: Date.now(),
                    });
                  }}
                  className="option-surface flex items-center justify-center gap-2 min-h-[52px] px-4 py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer"
                >
                  <input
                    id={inputId}
                    type="radio"
                    name="call_platform"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => onChangeCallPlatform(option.value)}
                    className="sr-only"
                  />
                  {activeRipple ? (
                    <span
                      key={activeRipple.id}
                      aria-hidden="true"
                      className="tap-ripple"
                      style={{ left: activeRipple.x, top: activeRipple.y }}
                    />
                  ) : null}
                  {isSelected ? (
                    <AnimatedCheck className="relative z-10 w-3.5 h-3.5 text-[var(--primary-fg)] shrink-0" />
                  ) : null}
                  <span className="relative z-10">{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* WhatsApp */}
        <div>
          <div className="floating-field" data-raised={whatsapp.length > 0 ? 'true' : 'false'}>
            <input
              id="whatsapp"
              name="whatsapp"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              required={whatsappRequired}
              value={whatsapp}
              onChange={(e) => onChangeWhatsapp(e.target.value.slice(0, 30))}
              onBlur={() => setTouched((prev) => ({ ...prev, whatsapp: true }))}
              aria-invalid={Boolean(whatsappError)}
              aria-describedby={whatsappError ? 'whatsapp-error' : undefined}
              className="floating-input"
            />
            <label htmlFor="whatsapp" className="floating-label">
              {question.fields.whatsappLabel}
            </label>
            <span aria-hidden="true" className="floating-underline" />
          </div>
          {whatsappError ? (
            <p id="whatsapp-error" role="alert" className="mt-2 text-sm font-medium text-[var(--form-error)]">
              {whatsappError}
            </p>
          ) : null}
        </div>

        {/* Hidden honeypot field */}
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
        >
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypotWebsite}
            onChange={(e) => onChangeHoneypotWebsite(e.target.value)}
          />
        </div>

        {/* Consent Line */}
        <p className="text-[15px] leading-[1.58] text-[var(--ink-helper)]">
          {question.fields.consentText}
          {showPrivacyLink ? (
            <>
              {' '}
              <a
                href={effectivePrivacyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--ink-heading)] underline underline-offset-4 hover:opacity-75 transition-opacity"
              >
                {question.fields.privacyLinkLabel}
              </a>
            </>
          ) : null}
        </p>

        {/* Marketing Consent Checkbox */}
        <label
          htmlFor="marketing_consent"
          className="flex items-start gap-3 min-h-[52px] py-2 cursor-pointer rounded-none"
        >
          <input
            id="marketing_consent"
            name="marketing_consent"
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => onChangeMarketingConsent(e.target.checked)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`mt-0.5 w-5 h-5 rounded-none border shrink-0 flex items-center justify-center transition-colors duration-200 ${
              marketingConsent
                ? 'border-[var(--ink-heading)] bg-[var(--ink-heading)] text-[var(--primary-fg)]'
                : 'border-[var(--line)] bg-transparent'
            }`}
          >
            {marketingConsent ? <AnimatedCheck className="w-3.5 h-3.5" /> : null}
          </span>
          <span className="text-[15px] text-[var(--ink-body)] leading-[1.45]">
            {question.fields.marketingConsentLabel}
          </span>
        </label>

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={!isFormValid}
            className="btn-primary w-full sm:w-auto px-9"
          >
            {question.buttonLabel ?? UI_COPY.continueButton}
          </button>
        </div>
      </div>
    </form>
  );
}
