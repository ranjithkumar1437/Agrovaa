import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@mandimitra/server';

describe('Express API Stage 2 endpoints', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('GET /api/health returns service status and cloud voice availability', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; voiceCloud: { sttAvailable: boolean } };
    expect(body.ok).toBe(true);
    expect(body.voiceCloud.sttAvailable).toBe(false);
  });

  it('POST /api/parse parses Telugu utterance and rejects invalid empty input', async () => {
    const okRes = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: '20 క్వింటాళ్ల వరి క్వింటాల్‌కు 2300 రూపాయలు',
        language: 'te',
      }),
    });
    expect(okRes.status).toBe(200);
    const parsed = (await okRes.json()) as { fields: { crop: { value: string }; offerPrice: { value: number } } };
    expect(parsed.fields.crop.value).toBe('Paddy');
    expect(parsed.fields.offerPrice.value).toBe(2300);

    const badRes = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '' }),
    });
    expect(badRes.status).toBe(400);
  });

  it('POST /api/evaluate enforces confirmation and returns deterministic breakdown', async () => {
    const unconfirmed = await fetch(`${baseUrl}/api/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        confirmed: false,
        language: 'en',
        transaction: {
          crop: 'Paddy',
          quantity: 10,
          quantityUnit: 'quintal',
          offerPrice: 2300,
          priceUnit: 'per_quintal',
        },
      }),
    });
    expect(unconfirmed.status).toBe(400);

    const confirmed = await fetch(`${baseUrl}/api/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        confirmed: true,
        language: 'hi',
        transaction: {
          crop: 'Paddy',
          quantity: 10,
          quantityUnit: 'quintal',
          offerPrice: 2300,
          priceUnit: 'per_quintal',
        },
      }),
    });
    expect(confirmed.status).toBe(200);
    const data = (await confirmed.json()) as {
      calculation: { netPaymentFormatted: string };
      explanation: { language: string };
    };
    expect(data.calculation.netPaymentFormatted).toBe('23000.00');
    expect(data.explanation.language).toBe('hi');
  });

  it('POST /api/voice/stt returns 501 honestly when cloud STT is not configured', async () => {
    const res = await fetch(`${baseUrl}/api/voice/stt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'te', audioBase64: 'AA==' }),
    });
    expect(res.status).toBe(501);
  });
});
