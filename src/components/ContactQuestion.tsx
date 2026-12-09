import { useState } from 'react';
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
import { Arrow } from './Art.tsx';
import { OptionMark, QuestionHeading } from './QuestionHeading.tsx';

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
  const [touched, setTouched] = useState({
    firstName: false,
    email: false,
    whatsapp: false,
  });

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
    <form onSubmit={handleSubmit} noValidate className="bf-question">
      <QuestionHeading
        focusKey={question.id}
        stepNumber={question.stepNumber}
        eyebrow={question.counterNote}
        text={question.heading}
        sub={question.sub}
        helper={question.helper}
      />

      <div className="bf-form">
        <div className="bf-field">
          <label htmlFor="first_name" className="bf-label">
            {question.fields.firstNameLabel}
          </label>
          <input
            id="first_name"
            name="first_name"
            type="text"
            autoComplete="given-name"
            maxLength={question.fields.firstNameMaxLength}
            required
            value={firstName}
            onChange={(e) => onChangeFirstName(e.target.value.slice(0, question.fields.firstNameMaxLength))}
            onBlur={() => setTouched((prev) => ({ ...prev, firstName: true }))}
            aria-invalid={Boolean(firstNameError)}
            aria-describedby={firstNameError ? 'first_name-error' : undefined}
            className="bf-input"
          />
          {firstNameError ? (
            <p id="first_name-error" role="alert" className="bf-error">
              {firstNameError}
            </p>
          ) : null}
        </div>

        <div className="bf-field">
          <label htmlFor="email" className="bf-label">
            {question.fields.emailLabel}
          </label>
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
            className="bf-input"
          />
          {emailError ? (
            <p id="email-error" role="alert" className="bf-error">
              {emailError}
            </p>
          ) : null}
        </div>

        <fieldset className="bf-fieldset bf-field">
          <legend className="bf-label">{question.fields.callPlatformLabel}</legend>
          <div className="bf-options bf-options--row" data-compact="true">
            {question.fields.callPlatformOptions.map((option) => {
              const isSelected = callPlatform === option.value;
              const inputId = `call_platform-${option.value}`;
              return (
                <label key={option.value} htmlFor={inputId} data-selected={isSelected} className="bf-option">
                  <input
                    id={inputId}
                    type="radio"
                    name="call_platform"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => onChangeCallPlatform(option.value)}
                    className="sr-only"
                  />
                  <OptionMark selected={isSelected} />
                  <span className="bf-option-text">
                    <span className="bf-option-label">{option.label}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="bf-field">
          <label htmlFor="whatsapp" className="bf-label">
            {question.fields.whatsappLabel}
          </label>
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
            className="bf-input"
          />
          {whatsappError ? (
            <p id="whatsapp-error" role="alert" className="bf-error">
              {whatsappError}
            </p>
          ) : null}
        </div>

        {/* Hidden honeypot field */}
        <div aria-hidden="true" className="bf-honeypot">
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

        <p className="bf-consent">
          {question.fields.consentText}
          {showPrivacyLink ? (
            <>
              {' '}
              <a href={effectivePrivacyUrl} target="_blank" rel="noopener noreferrer" className="bf-inline-link">
                {question.fields.privacyLinkLabel}
              </a>
            </>
          ) : null}
        </p>

        <label htmlFor="marketing_consent" className="bf-check-row">
          <input
            id="marketing_consent"
            name="marketing_consent"
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => onChangeMarketingConsent(e.target.checked)}
          />
          <span>{question.fields.marketingConsentLabel}</span>
        </label>

        <div className="bf-actions">
          <button type="submit" disabled={!isFormValid} className="cx-btn cx-btn--primary bf-btn">
            {question.buttonLabel ?? UI_COPY.continueButton} <Arrow />
          </button>
        </div>
      </div>
    </form>
  );
}
