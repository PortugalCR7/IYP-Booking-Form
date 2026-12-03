import { useEffect, useState } from 'react';
import {
  BOOKING_PAGE_URL,
  CONTACT_EMAIL,
  PRIVACY_URL,
  STAY_CONNECTED_URL,
} from '../config/applicationConfig.ts';
import {
  isSafeHttpUrl,
  isSafeMailtoEmail,
  normalizeGoogleBookingEmbedUrl,
} from './validation.ts';

export interface RuntimePublicConfig {
  bookingPageUrl: string;
  bookingEmbedUrl: string;
  privacyUrl: string;
  stayConnectedUrl: string;
  contactEmail: string;
  loaded: boolean;
}

function buildStaticConfig(): RuntimePublicConfig {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
  const rawBooking = (BOOKING_PAGE_URL || env.VITE_BOOKING_PAGE_URL || '').trim();
  const safeBooking = isSafeHttpUrl(rawBooking) ? rawBooking : '';
  const rawPrivacy = (PRIVACY_URL || env.VITE_PRIVACY_URL || '').trim();
  const rawStay = (STAY_CONNECTED_URL || env.VITE_STAY_CONNECTED_URL || '').trim();
  const rawEmail = (CONTACT_EMAIL || env.VITE_CONTACT_EMAIL || '').trim();

  return {
    bookingPageUrl: safeBooking,
    bookingEmbedUrl: normalizeGoogleBookingEmbedUrl(safeBooking),
    privacyUrl: isSafeHttpUrl(rawPrivacy) ? rawPrivacy : '',
    stayConnectedUrl: isSafeHttpUrl(rawStay) ? rawStay : '',
    contactEmail: isSafeMailtoEmail(rawEmail) ? rawEmail : '',
    loaded: false,
  };
}

let cachedConfig: RuntimePublicConfig | null = null;

export function useRuntimeConfig(refreshWhenEmpty = false): RuntimePublicConfig {
  const [config, setConfig] = useState<RuntimePublicConfig>(() => cachedConfig ?? buildStaticConfig());

  useEffect(() => {
    const hasResolvedBooking = Boolean(cachedConfig?.loaded && cachedConfig.bookingPageUrl);
    if (hasResolvedBooking) return;
    if (cachedConfig?.loaded && !refreshWhenEmpty) return;

    let active = true;
    if (refreshWhenEmpty && !config.bookingPageUrl) {
      setConfig((prev) => (prev.loaded ? { ...prev, loaded: false } : prev));
    }

    fetch('/api/config', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<RuntimePublicConfig> | null) => {
        if (!active) return;
        const base = buildStaticConfig();
        const serverBooking =
          typeof data?.bookingPageUrl === 'string' && isSafeHttpUrl(data.bookingPageUrl)
            ? data.bookingPageUrl.trim()
            : '';
        const serverEmbed =
          typeof data?.bookingEmbedUrl === 'string' && isSafeHttpUrl(data.bookingEmbedUrl)
            ? data.bookingEmbedUrl.trim()
            : '';

        const bookingPageUrl = base.bookingPageUrl || serverBooking;
        const bookingEmbedUrl =
          base.bookingPageUrl
            ? serverEmbed && serverBooking === base.bookingPageUrl
              ? serverEmbed
              : base.bookingEmbedUrl
            : serverEmbed || normalizeGoogleBookingEmbedUrl(serverBooking);

        const privacyUrl =
          base.privacyUrl ||
          (typeof data?.privacyUrl === 'string' && isSafeHttpUrl(data.privacyUrl)
            ? data.privacyUrl.trim()
            : '');

        const stayConnectedUrl =
          base.stayConnectedUrl ||
          (typeof data?.stayConnectedUrl === 'string' && isSafeHttpUrl(data.stayConnectedUrl)
            ? data.stayConnectedUrl.trim()
            : '');

        const contactEmail =
          base.contactEmail ||
          (typeof data?.contactEmail === 'string' && isSafeMailtoEmail(data.contactEmail)
            ? data.contactEmail.trim()
            : '');

        const resolved: RuntimePublicConfig = {
          bookingPageUrl,
          bookingEmbedUrl,
          privacyUrl,
          stayConnectedUrl,
          contactEmail,
          loaded: true,
        };
        if (resolved.bookingPageUrl) {
          cachedConfig = resolved;
        }
        setConfig(resolved);
      })
      .catch(() => {
        if (!active) return;
        const fallback = { ...buildStaticConfig(), loaded: true };
        setConfig(fallback);
      });

    return () => {
      active = false;
    };
  }, [refreshWhenEmpty, config.bookingPageUrl]);

  return config;
}
