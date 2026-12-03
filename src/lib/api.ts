import { type ApplicationPayload } from './validation.ts';

export interface SubmitResult {
  ok: boolean;
}

async function postOnce(
  payload: ApplicationPayload,
  websiteHoneypot: string
): Promise<boolean> {
  try {
    const response = await fetch('/api/application', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        website: websiteHoneypot,
      }),
    });

    if (!response.ok) return false;
    const json = (await response.json()) as { ok?: unknown };
    return json?.ok === true;
  } catch {
    return false;
  }
}

/**
 * Sends application data to POST /api/application.
 * Retries once on failure and never throws, so the visitor is never blocked.
 */
export async function submitApplicationWithRetry(
  payload: ApplicationPayload,
  websiteHoneypot = ''
): Promise<SubmitResult> {
  const firstAttempt = await postOnce(payload, websiteHoneypot);
  if (firstAttempt) {
    return { ok: true };
  }

  // Retry once after a brief pause
  await new Promise((resolve) => setTimeout(resolve, 400));
  const secondAttempt = await postOnce(payload, websiteHoneypot);
  return { ok: secondAttempt };
}
