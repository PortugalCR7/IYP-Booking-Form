import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  BOOKING_PAGE_URL,
  CALENDAR_CONFIG,
  CONTACT_EMAIL,
  type CallPlatform,
} from '../config/applicationConfig.ts';
import {
  interpolateTemplate,
  isSafeHttpUrl,
  isSafeMailtoEmail,
  normalizeGoogleBookingEmbedUrl,
} from '../lib/validation.ts';
import { Plate } from './Art.tsx';

interface CalendarScreenProps {
  firstName: string;
  email: string;
  callPlatform: CallPlatform;
  saveError: boolean;
  retrying: boolean;
  onRetrySave: () => void;
  bookingPageUrl?: string;
  bookingEmbedUrl?: string;
  contactEmail?: string;
  configLoaded?: boolean;
}

export function CalendarScreen({
  firstName,
  email,
  callPlatform,
  saveError,
  retrying,
  onRetrySave,
  bookingPageUrl,
  bookingEmbedUrl,
  contactEmail,
  configLoaded = true,
}: CalendarScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const effectiveBookingUrl = (bookingPageUrl ?? BOOKING_PAGE_URL).trim();
  const hasBookingUrl = isSafeHttpUrl(effectiveBookingUrl);
  const effectiveEmbedUrl = hasBookingUrl
    ? isSafeHttpUrl(bookingEmbedUrl ?? '')
      ? (bookingEmbedUrl ?? '').trim()
      : normalizeGoogleBookingEmbedUrl(effectiveBookingUrl)
    : '';
  const effectiveContactEmail = (contactEmail ?? CONTACT_EMAIL).trim();
  const hasContactEmail = isSafeMailtoEmail(effectiveContactEmail);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!effectiveEmbedUrl) return;
    setIframeLoaded(false);
    const fallbackTimer = setTimeout(() => {
      setIframeLoaded(true);
    }, 4500);
    return () => clearTimeout(fallbackTimer);
  }, [effectiveEmbedUrl]);

  const title = interpolateTemplate(CALENDAR_CONFIG.titleTemplate, {
    first_name: firstName.trim(),
  });
  const hint = interpolateTemplate(CALENDAR_CONFIG.hintTemplate, {
    email: email.trim(),
  });
  const platformHint = CALENDAR_CONFIG.platformHints[callPlatform];

  const skeleton = (cells: number) => (
    <div aria-hidden="true" className="bf-skeleton">
      <span className="bf-skeleton-bar" style={{ width: '12rem', height: 28 }} />
      <span className="bf-skeleton-bar" style={{ width: '18rem', maxWidth: '100%', height: 16 }} />
      <div className="bf-skeleton-grid">
        {Array.from({ length: cells }).map((_, i) => (
          <span key={i} className="bf-skeleton-bar" style={{ height: 40 }} />
        ))}
      </div>
    </div>
  );

  return (
    <section className="bf-calendar" aria-labelledby="bf-calendar-title">
      <div className="bf-calendar-head">
        <Plate name="call" className="bf-plate--small" />
        {saveError ? (
          <div role="alert" className="bf-notice">
            <span>{CALENDAR_CONFIG.saveErrorMessage}</span>
            <button type="button" disabled={retrying} onClick={onRetrySave} className="cx-btn cx-btn--secondary bf-btn bf-btn--small">
              {CALENDAR_CONFIG.saveErrorRetry}
            </button>
          </div>
        ) : null}
        <h1 id="bf-calendar-title" ref={headingRef} tabIndex={-1} data-screen-heading className="cx-display cx-display--sm bf-headline">
          {title}
        </h1>
        <p className="cx-lead bf-lead">{CALENDAR_CONFIG.body}</p>
        <p className="bf-muted">{hint}</p>
        <p className="bf-platform">{platformHint}</p>
      </div>

      <div className="bf-booking">
        <div className="bf-booking-bar">
          <span className="bf-label">{CALENDAR_CONFIG.iframeTitle}</span>
          {hasBookingUrl ? (
            <a href={effectiveBookingUrl} target="_blank" rel="noopener noreferrer" className="bf-link bf-link--small">
              Open in a new tab <ExternalLink className="bf-icon" aria-hidden="true" />
            </a>
          ) : null}
        </div>

        {hasBookingUrl ? (
          <div className="bf-booking-frame">
            {!iframeLoaded ? skeleton(28) : null}
            <iframe
              key={effectiveEmbedUrl}
              src={effectiveEmbedUrl}
              title={CALENDAR_CONFIG.iframeTitle}
              width="100%"
              height="700"
              loading="eager"
              referrerPolicy="no-referrer-when-downgrade"
              onLoad={() => setIframeLoaded(true)}
            />
          </div>
        ) : !configLoaded ? (
          <div className="bf-booking-frame bf-booking-frame--short">{skeleton(21)}</div>
        ) : (
          <div className="bf-booking-empty">
            <p className="cx-body">{CALENDAR_CONFIG.emptyBookingUrlNotice}</p>
            {hasContactEmail ? (
              <a href={`mailto:${effectiveContactEmail}`} className="bf-link">
                {CALENDAR_CONFIG.fallbackNoTimeWorks}
              </a>
            ) : null}
          </div>
        )}
      </div>

      {hasBookingUrl ? (
        <div className="bf-calendar-foot">
          <a href={effectiveBookingUrl} target="_blank" rel="noopener noreferrer" className="bf-link">
            {CALENDAR_CONFIG.fallbackCalendarNotLoading}
          </a>
          {hasContactEmail ? (
            <a href={`mailto:${effectiveContactEmail}`} className="bf-link">
              {CALENDAR_CONFIG.fallbackNoTimeWorks}
            </a>
          ) : null}
          <p className="bf-muted">{CALENDAR_CONFIG.closingNote}</p>
        </div>
      ) : null}
    </section>
  );
}
