import 'dotenv/config';
import express, { type Express, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  BOOKING_PAGE_URL as CONFIG_BOOKING_PAGE_URL,
  CONTACT_EMAIL as CONFIG_CONTACT_EMAIL,
  PRIVACY_URL as CONFIG_PRIVACY_URL,
  STAY_CONNECTED_URL as CONFIG_STAY_CONNECTED_URL,
} from './src/config/applicationConfig.ts';
import {
  isSafeHttpUrl,
  isSafeMailtoEmail,
  normalizeGoogleBookingEmbedUrl,
  validateApplicationRequestBody,
} from './src/lib/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface ServerOptions {
  webhookUrl?: string;
  webhookSecret?: string;
  bookingPageUrl?: string;
  privacyUrl?: string;
  stayConnectedUrl?: string;
  contactEmail?: string;
  fetchImpl?: typeof fetch;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  allowLocalWebhookForTests?: boolean;
}

interface RateLimitBucket {
  timestamps: number[];
}

const PRIVATE_IP_RE =
  /^(127\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|0\.|::1$|fc|fd|fe80)/i;

function isAllowedWebhookUrl(rawUrl: string, allowLocalForTests: boolean): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (!allowLocalForTests) {
      if (parsed.protocol !== 'https:') return false;
      if (
        hostname === 'localhost' ||
        hostname.endsWith('.local') ||
        hostname.endsWith('.internal') ||
        PRIVATE_IP_RE.test(hostname)
      ) {
        return false;
      }
    } else if (hostname === '169.254.169.254') {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function createApp(options: ServerOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const rateLimitMax = options.rateLimitMax ?? 20;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 10 * 60 * 1000;
  const buckets = new Map<string, RateLimitBucket>();

  function checkRateLimit(ip: string, now: number): boolean {
    const cutoff = now - rateLimitWindowMs;

    // Periodic cleanup if map grows
    if (buckets.size > 1000) {
      for (const [key, bucket] of buckets.entries()) {
        const active = bucket.timestamps.filter((t) => t > cutoff);
        if (active.length === 0) {
          buckets.delete(key);
        } else {
          bucket.timestamps = active;
        }
      }
    }

    const existing = buckets.get(ip);
    const activeTimestamps = existing
      ? existing.timestamps.filter((t) => t > cutoff)
      : [];

    if (activeTimestamps.length >= rateLimitMax) {
      buckets.set(ip, { timestamps: activeTimestamps });
      return false;
    }

    activeTimestamps.push(now);
    buckets.set(ip, { timestamps: activeTimestamps });
    return true;
  }

  app.use(express.json({ limit: '16kb' }));

  // Malformed JSON error handler (never echo personal data)
  app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
    if (err && typeof err === 'object' && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
      return;
    }
    next(err);
  });

  app.post('/api/application', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp, Date.now())) {
      res.status(429).json({ ok: false, error: 'Too many requests' });
      return;
    }

    const validation = validateApplicationRequestBody(req.body);
    if (!validation.ok) {
      res.status(400).json({ ok: false, error: validation.error });
      return;
    }

    // Silently ignore honeypot submissions without calling the webhook
    if (validation.honeypotTriggered) {
      res.status(200).json({ ok: true });
      return;
    }

    const webhookUrl = (options.webhookUrl ?? process.env.FORM_WEBHOOK_URL ?? '').trim();
    const webhookSecret = options.webhookSecret ?? process.env.FORM_WEBHOOK_SECRET ?? '';
    const allowLocal = Boolean(options.allowLocalWebhookForTests);

    if (!isAllowedWebhookUrl(webhookUrl, allowLocal)) {
      res.status(503).json({ ok: false, error: 'Submission service unavailable' });
      return;
    }

    const fetchFn = options.fetchImpl ?? fetch;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const upstream = await fetchFn(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        redirect: 'follow',
        signal: controller.signal,
        body: JSON.stringify({
          secret: webhookSecret,
          data: validation.data,
        }),
      });

      const rawBody = await upstream.text();
      const safeBody = webhookSecret
        ? rawBody.split(webhookSecret).join('[REDACTED]')
        : rawBody;
      console.log('[webhook]', {
        status: upstream.status,
        body: safeBody.slice(0, 200),
      });

      if (!upstream.ok) {
        res.status(502).json({ ok: false, error: 'Upstream rejected request' });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        res.status(502).json({ ok: false, error: 'Invalid upstream response' });
        return;
      }

      if (parsed && typeof parsed === 'object' && (parsed as { ok?: unknown }).ok === true) {
        res.status(200).json({ ok: true });
        return;
      }

      res.status(502).json({ ok: false, error: 'Upstream did not confirm save' });
    } catch (err: unknown) {
      console.error(
        '[webhook] request failed:',
        err instanceof Error ? err.message : 'Unknown error'
      );
      res.status(502).json({ ok: false, error: 'Failed to reach upstream service' });
    } finally {
      clearTimeout(timeout);
    }
  });

  const resolvedBookingCache = new Map<string, { embedUrl: string; expiresAt: number }>();

  async function resolveEmbedBookingUrl(rawUrl: string): Promise<string> {
    if (!isSafeHttpUrl(rawUrl)) return '';
    const trimmed = rawUrl.trim();
    const parsed = new URL(trimmed);

    // Resolve calendar.app.google short links (which send X-Frame-Options: SAMEORIGIN)
    // to their underlying embeddable calendar.google.com appointment schedule URL (?gv=true).
    if (parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === 'calendar.app.google') {
      const cached = resolvedBookingCache.get(trimmed);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.embedUrl;
      }

      const fetchFn = options.fetchImpl ?? fetch;
      for (const method of ['HEAD', 'GET'] as const) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5_000);
        try {
          const res = await fetchFn(trimmed, {
            method,
            redirect: 'manual',
            signal: controller.signal,
          });
          const location = res.headers.get('location') || '';
          if (location && isSafeHttpUrl(location)) {
            const target = new URL(location);
            if (
              target.protocol === 'https:' &&
              target.hostname.toLowerCase() === 'calendar.google.com'
            ) {
              const embedUrl = normalizeGoogleBookingEmbedUrl(target.toString());
              resolvedBookingCache.set(trimmed, {
                embedUrl,
                expiresAt: Date.now() + 15 * 60 * 1000,
              });
              return embedUrl;
            }
          }
        } catch {
          // Try next method or fall through to normalized URL
        } finally {
          clearTimeout(timeout);
        }
      }
    }

    return normalizeGoogleBookingEmbedUrl(trimmed);
  }

  app.get('/api/config', async (_req: Request, res: Response) => {
    const rawBooking = (
      options.bookingPageUrl ??
      CONFIG_BOOKING_PAGE_URL ??
      ''
    ).trim() ||
      (process.env.BOOKING_PAGE_URL ?? process.env.VITE_BOOKING_PAGE_URL ?? '').trim();

    const rawPrivacy = (
      options.privacyUrl ??
      CONFIG_PRIVACY_URL ??
      ''
    ).trim() ||
      (process.env.PRIVACY_URL ?? process.env.VITE_PRIVACY_URL ?? '').trim();

    const rawStayConnected = (
      options.stayConnectedUrl ??
      CONFIG_STAY_CONNECTED_URL ??
      ''
    ).trim() ||
      (process.env.STAY_CONNECTED_URL ?? process.env.VITE_STAY_CONNECTED_URL ?? '').trim();

    const rawContactEmail = (
      options.contactEmail ??
      CONFIG_CONTACT_EMAIL ??
      ''
    ).trim() ||
      (process.env.CONTACT_EMAIL ?? process.env.VITE_CONTACT_EMAIL ?? '').trim();

    const bookingPageUrl = isSafeHttpUrl(rawBooking) ? rawBooking : '';
    const bookingEmbedUrl = bookingPageUrl ? await resolveEmbedBookingUrl(bookingPageUrl) : '';

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      bookingPageUrl,
      bookingEmbedUrl,
      privacyUrl: isSafeHttpUrl(rawPrivacy) ? rawPrivacy : '',
      stayConnectedUrl: isSafeHttpUrl(rawStayConnected) ? rawStayConnected : '',
      contactEmail: isSafeMailtoEmail(rawContactEmail) ? rawContactEmail : '',
    });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const webhookUrl = (options.webhookUrl ?? process.env.FORM_WEBHOOK_URL ?? '').trim();
    const webhookSecret = (options.webhookSecret ?? process.env.FORM_WEBHOOK_SECRET ?? '').trim();
    res.status(200).json({
      webhookUrlSet: Boolean(webhookUrl),
      secretSet: Boolean(webhookSecret),
    });
  });

  return app;
}

async function startServer(): Promise<void> {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer().catch((err: unknown) => {
    console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
    process.exit(1);
  });
}
