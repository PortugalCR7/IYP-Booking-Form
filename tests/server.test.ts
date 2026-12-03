import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { type AddressInfo } from 'node:net';
import { createApp } from '../server.ts';

function makeValidPayload(overrides: Record<string, unknown> = {}) {
  return {
    submission_id: '44444444-4444-4444-8444-444444444444',
    form_version: '1',
    status: 'application_complete',
    timezone: 'America/New_York',
    fit_tier: 'ready',
    source: 'quiz',
    quiz_response_id: 'q_01',
    result_direction: 'descent',
    result_archetype: 'seeker',
    utm_source: 'instagram',
    utm_medium: 'social',
    utm_campaign: 'launch',
    current_season: ['crossroads'],
    current_season_other: '',
    longing: 'descent',
    tried: ['therapy', 'breathwork'],
    tried_other: '',
    support_sought: 'initiation',
    commitment: 'ready',
    format_interest: 'one_to_one',
    first_name: 'Maya',
    email: 'maya@example.com',
    call_platform: 'whatsapp',
    whatsapp: '+1 (512) 555-0199',
    marketing_consent: true,
    investment_stance: 'payment_plan',
    anything_else: 'Ready to begin.',
    website: '',
    ...overrides,
  };
}

async function startTestServer(options: Parameters<typeof createApp>[0]) {
  const app = createApp(options);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

test('POST /api/application forwards { secret, data } to webhook and succeeds only when upstream returns ok: true', async () => {
  const captured: Array<{ url: string; body: unknown; redirect?: RequestRedirect }> = [];

  const stubFetch: typeof fetch = async (input, init) => {
    captured.push({
      url: String(input),
      body: JSON.parse(String(init?.body ?? '{}')),
      redirect: init?.redirect,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const srv = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: 'super-secret-value',
    fetchImpl: stubFetch,
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });

    assert.equal(captured.length, 1);
    assert.equal(captured[0].url, 'https://example.com/webhook');
    assert.equal(captured[0].redirect, 'follow');
    const sent = captured[0].body as { secret: string; data: Record<string, unknown> };
    assert.equal(sent.secret, 'super-secret-value');
    assert.equal(sent.data.whatsapp, '+15125550199');
    assert.equal(sent.data.fit_tier, 'ready');
    assert.equal('website' in sent.data, false);
  } finally {
    await srv.close();
  }
});

test('POST /api/application returns 502 if upstream JSON does not have ok: true', async () => {
  const stubFetch: typeof fetch = async () =>
    new Response(JSON.stringify({ ok: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const srv = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: 'secret',
    fetchImpl: stubFetch,
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(res.status, 502);
    const json = (await res.json()) as { ok: boolean };
    assert.equal(json.ok, false);
  } finally {
    await srv.close();
  }
});

test('POST /api/application rejects unknown fields, crisis answers, invalid enums, and bad WhatsApp numbers', async () => {
  let fetchCalled = false;
  const stubFetch: typeof fetch = async () => {
    fetchCalled = true;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const srv = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: 'secret',
    fetchImpl: stubFetch,
  });

  try {
    // Unknown field
    const unknownRes = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload({ injected_field: 'malicious' })),
    });
    assert.equal(unknownRes.status, 400);

    // Crisis answer must never be accepted
    const crisisRes = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload({ support_sought: 'crisis' })),
    });
    assert.equal(crisisRes.status, 400);

    // Invalid WhatsApp when call_platform = whatsapp
    const badWaRes = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload({ call_platform: 'whatsapp', whatsapp: '555-1234' })),
    });
    assert.equal(badWaRes.status, 400);

    // Exclusive tried option combined with others
    const exclusiveRes = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload({ tried: ['first_step', 'therapy'] })),
    });
    assert.equal(exclusiveRes.status, 400);

    assert.equal(fetchCalled, false);
  } finally {
    await srv.close();
  }
});

test('POST /api/application silently ignores honeypot submissions without calling webhook', async () => {
  let fetchCalled = false;
  const stubFetch: typeof fetch = async () => {
    fetchCalled = true;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const srv = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: 'secret',
    fetchImpl: stubFetch,
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload({ website: 'https://spam.example' })),
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(fetchCalled, false);
  } finally {
    await srv.close();
  }
});

test('POST /api/application enforces 20 requests per IP per 10 minutes rate limit', async () => {
  const stubFetch: typeof fetch = async () =>
    new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const srv = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: 'secret',
    fetchImpl: stubFetch,
    rateLimitMax: 20,
    rateLimitWindowMs: 10 * 60 * 1000,
  });

  try {
    for (let i = 0; i < 20; i++) {
      const res = await fetch(`${srv.baseUrl}/api/application`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(makeValidPayload()),
      });
      assert.equal(res.status, 200, `Request ${i + 1} should succeed`);
    }

    const blocked = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(blocked.status, 429);
  } finally {
    await srv.close();
  }
});

test('GET /api/health returns { webhookUrlSet, secretSet } booleans without exposing values', async () => {
  const srvBothSet = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: 'top-secret',
  });
  const srvNoneSet = await startTestServer({
    webhookUrl: '',
    webhookSecret: '',
  });

  try {
    const res1 = await fetch(`${srvBothSet.baseUrl}/api/health`);
    assert.equal(res1.status, 200);
    assert.deepEqual(await res1.json(), { webhookUrlSet: true, secretSet: true });

    const res2 = await fetch(`${srvNoneSet.baseUrl}/api/health`);
    assert.equal(res2.status, 200);
    assert.deepEqual(await res2.json(), { webhookUrlSet: false, secretSet: false });
  } finally {
    await srvBothSet.close();
    await srvNoneSet.close();
  }
});

test('POST /api/application sends Content-Type application/json, follows redirects, and logs status + first 200 body chars without secret', async () => {
  const secret = 'never-log-this-secret-999';
  const longResponseText = JSON.stringify({
    ok: true,
    echo: secret,
    padding: 'x'.repeat(400),
  });
  let capturedContentType = '';
  let capturedRedirect: RequestRedirect | undefined;

  const stubFetch: typeof fetch = async (_input, init) => {
    const headers = init?.headers as Record<string, string>;
    capturedContentType = headers['Content-Type'] ?? '';
    capturedRedirect = init?.redirect;
    return new Response(longResponseText, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const logged: unknown[][] = [];
  const originalLog = console.log;
  console.log = (...args: unknown[]) => {
    logged.push(args);
  };

  const srv = await startTestServer({
    webhookUrl: 'https://example.com/webhook',
    webhookSecret: secret,
    fetchImpl: stubFetch,
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/application`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(res.status, 200);
    assert.equal(capturedContentType, 'application/json');
    assert.equal(capturedRedirect, 'follow');

    const webhookLog = logged.find((entry) => entry[0] === '[webhook]');
    assert.ok(webhookLog, 'Expected webhook response log');
    const payload = webhookLog[1] as { status: number; body: string };
    assert.equal(payload.status, 200);
    assert.ok(payload.body.length <= 200);
    assert.equal(payload.body.includes(secret), false);
  } finally {
    console.log = originalLog;
    await srv.close();
  }
});

test('GET /api/config normalizes Google Appointment Schedule URLs with gv=true and resolves calendar.app.google short links', async () => {
  const stubFetch: typeof fetch = async (input) => {
    assert.equal(String(input), 'https://calendar.app.google/abc123XYZ');
    return new Response(null, {
      status: 302,
      headers: {
        location: 'https://calendar.google.com/calendar/appointments/schedules/AcZssZExample123',
      },
    });
  };

  const srvShort = await startTestServer({
    bookingPageUrl: 'https://calendar.app.google/abc123XYZ',
    contactEmail: 'david@example.com',
    fetchImpl: stubFetch,
  });

  const srvDirect = await startTestServer({
    bookingPageUrl: 'https://calendar.google.com/calendar/appointments/schedules/AcZssZDirect456',
  });

  try {
    const res1 = await fetch(`${srvShort.baseUrl}/api/config`);
    assert.equal(res1.status, 200);
    assert.equal(res1.headers.get('cache-control'), 'no-store');
    const data1 = (await res1.json()) as {
      bookingPageUrl: string;
      bookingEmbedUrl: string;
      contactEmail: string;
    };
    assert.equal(data1.bookingPageUrl, 'https://calendar.app.google/abc123XYZ');
    assert.equal(
      data1.bookingEmbedUrl,
      'https://calendar.google.com/calendar/appointments/schedules/AcZssZExample123?gv=true'
    );
    assert.equal(data1.contactEmail, 'david@example.com');

    const res2 = await fetch(`${srvDirect.baseUrl}/api/config`);
    assert.equal(res2.status, 200);
    assert.equal(res2.headers.get('cache-control'), 'no-store');
    const data2 = (await res2.json()) as { bookingEmbedUrl: string };
    assert.equal(
      data2.bookingEmbedUrl,
      'https://calendar.google.com/calendar/appointments/schedules/AcZssZDirect456?gv=true'
    );
  } finally {
    await srvShort.close();
    await srvDirect.close();
  }
});

test('GET /api/config falls back to GET redirect lookup if HEAD fails on calendar.app.google', async () => {
  const methods: string[] = [];
  const stubFetch: typeof fetch = async (_input, init) => {
    const method = init?.method ?? 'GET';
    methods.push(method);
    if (method === 'HEAD') {
      return new Response(null, { status: 405 });
    }
    return new Response(null, {
      status: 302,
      headers: {
        location: 'https://calendar.google.com/calendar/appointments/schedules/AcZssZFallback789',
      },
    });
  };

  const srv = await startTestServer({
    bookingPageUrl: 'https://calendar.app.google/fallbackTest',
    fetchImpl: stubFetch,
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/config`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as { bookingEmbedUrl: string };
    assert.deepEqual(methods, ['HEAD', 'GET']);
    assert.equal(
      data.bookingEmbedUrl,
      'https://calendar.google.com/calendar/appointments/schedules/AcZssZFallback789?gv=true'
    );
  } finally {
    await srv.close();
  }
});


