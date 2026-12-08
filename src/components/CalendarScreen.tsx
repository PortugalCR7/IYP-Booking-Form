import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import {
  BOOKING_PAGE_URL,
  CALENDAR_CONFIG,
  CONTACT_EMAIL,
  UI_COPY,
  type CallPlatform,
} from '../config/applicationConfig.ts';
import {
  interpolateTemplate,
  isSafeHttpUrl,
  isSafeMailtoEmail,
  normalizeGoogleBookingEmbedUrl,
} from '../lib/validation.ts';
import { EditorialHeading } from './EditorialHeading.tsx';

interface CalendarScreenProps {
  firstName: string;
  email: string;
  callPlatform: CallPlatform;
  saveError: boolean;
  retrying: boolean;
  onRetrySave: () => void;
  onBack: () => void;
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
  onBack,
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
    headingRef.current?.focus();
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

  return (
    <div className="w-full max-w-[640px] mx-auto">
      <div className="glass-panel p-6 sm:p-12 mb-6">
        <div className="pb-5 mb-2 border-b border-[var(--cx-rule)]">
          <button type="button" onClick={onBack} className="btn-secondary-text -ml-1 -my-2">
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{UI_COPY.backButton}</span>
          </button>
        </div>

        {saveError ? (
          <div
            role="alert"
            className="mt-5 mb-2 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 bg-[var(--cx-paper)] border border-[var(--cx-gold)] text-sm text-[var(--ink-heading)]"
          >
            <span className="font-medium">{CALENDAR_CONFIG.saveErrorMessage}</span>
            <button
              type="button"
              disabled={retrying}
              onClick={onRetrySave}
              className="btn-primary !min-h-[44px] !h-[44px] !px-5 text-sm"
            >
              {CALENDAR_CONFIG.saveErrorRetry}
            </button>
          </div>
        ) : null}

        <header className="pt-4">
          <EditorialHeading
            headingRef={headingRef}
            text={title}
            className="editorial-heading mb-5"
          />

          <p className="editorial-body mb-3">{CALENDAR_CONFIG.body}</p>
          <p className="editorial-helper mb-2">{hint}</p>
          <p className="text-[15px] font-medium text-[var(--ink-heading)] leading-[1.5]">{platformHint}</p>
        </header>
      </div>

      {hasBookingUrl ? (
        <>
          <div className="calendar-panel w-full p-5">
            {/* Slim header row inside the booking panel */}
            <div className="flex items-center justify-between gap-4 pb-3.5 mb-4 border-b border-[var(--cx-rule)]">
              <span className="editorial-micro text-[var(--ink-heading)]">
                {CALENDAR_CONFIG.iframeTitle}
              </span>
              <a
                href={effectiveBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] text-[15px] font-medium text-[var(--ink-helper)] hover:text-[var(--ink-heading)] underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                <span>Open in a new tab</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>

            <div className="relative w-full h-[900px] md:h-[700px] min-h-[900px] md:min-h-[700px] overflow-hidden bg-white">
              {!iframeLoaded ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 z-0 p-4 sm:p-6 flex flex-col gap-5 bg-white pointer-events-none"
                >
                  <div className="skeleton-bar h-7 w-48 rounded-none">
                    <div className="skeleton-shimmer" />
                  </div>
                  <div className="skeleton-bar h-4 w-72 max-w-full rounded-none">
                    <div className="skeleton-shimmer" />
                  </div>
                  <div className="grid grid-cols-7 gap-2 mt-2">
                    {Array.from({ length: 28 }).map((_, i) => (
                      <div key={i} className="skeleton-bar h-10 rounded-none">
                        <div className="skeleton-shimmer" />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col gap-3 mt-4">
                    <div className="skeleton-bar h-12 w-full rounded-none">
                      <div className="skeleton-shimmer" />
                    </div>
                    <div className="skeleton-bar h-12 w-full rounded-none">
                      <div className="skeleton-shimmer" />
                    </div>
                    <div className="skeleton-bar h-12 w-full rounded-none">
                      <div className="skeleton-shimmer" />
                    </div>
                  </div>
                </div>
              ) : null}

              <iframe
                key={effectiveEmbedUrl}
                src={effectiveEmbedUrl}
                title={CALENDAR_CONFIG.iframeTitle}
                width="100%"
                height="700"
                loading="eager"
                referrerPolicy="no-referrer-when-downgrade"
                onLoad={() => setIframeLoaded(true)}
                className="relative z-10 w-full h-[900px] md:h-[700px] min-h-[900px] md:min-h-[700px] border-0 block bg-transparent"
              />
            </div>
          </div>

          <div className="mt-6 px-2 flex flex-col gap-2 text-[15px]">
            <a
              href={effectiveBookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[52px] font-medium text-[var(--ink-heading)] underline underline-offset-4 hover:opacity-75 transition-opacity w-fit"
            >
              <span>{CALENDAR_CONFIG.fallbackCalendarNotLoading}</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            {hasContactEmail ? (
              <a
                href={`mailto:${effectiveContactEmail}`}
                className="inline-flex items-center min-h-[52px] text-[var(--ink-body)] underline underline-offset-4 hover:text-[var(--ink-heading)] transition-colors w-fit"
              >
                {CALENDAR_CONFIG.fallbackNoTimeWorks}
              </a>
            ) : null}

            <p className="editorial-helper pt-1">{CALENDAR_CONFIG.closingNote}</p>
          </div>
        </>
      ) : !configLoaded ? (
        <div className="calendar-panel w-full p-5">
          <div className="flex items-center justify-between gap-4 pb-3.5 mb-4 border-b border-[var(--cx-rule)]">
            <span className="editorial-micro text-[var(--ink-heading)]">{CALENDAR_CONFIG.iframeTitle}</span>
          </div>
          <div
            aria-hidden="true"
            className="w-full h-[420px] p-4 flex flex-col gap-5 bg-white"
          >
            <div className="skeleton-bar h-7 w-48 rounded-none">
              <div className="skeleton-shimmer" />
            </div>
            <div className="grid grid-cols-7 gap-2 mt-2">
              {Array.from({ length: 21 }).map((_, i) => (
                <div key={i} className="skeleton-bar h-10 rounded-none">
                  <div className="skeleton-shimmer" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="calendar-panel w-full p-5 sm:p-10">
          <div className="flex items-center justify-between gap-4 pb-3.5 mb-5 border-b border-[var(--cx-rule)]">
            <span className="editorial-micro text-[var(--ink-heading)]">{CALENDAR_CONFIG.iframeTitle}</span>
          </div>

          <p className="editorial-body">{CALENDAR_CONFIG.emptyBookingUrlNotice}</p>

          {hasContactEmail ? (
            <div className="mt-5">
              <a
                href={`mailto:${effectiveContactEmail}`}
                className="inline-flex items-center min-h-[52px] text-[15px] font-medium text-[var(--ink-heading)] underline underline-offset-4 hover:opacity-75 transition-opacity"
              >
                {CALENDAR_CONFIG.fallbackNoTimeWorks}
              </a>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
