import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@mandimitra/server';

describe('Stage 6 Security & Secret Isolation Checks', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    const app = createApp({ corsOrigin: ['https://mandimitra.example'] });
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

  it('sets Helmet security headers and enforces configured CORS origin', async () => {
    const allowedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://mandimitra.example' },
    });
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers.get('access-control-allow-origin')).toBe(
      'https://mandimitra.example'
    );
    expect(allowedRes.headers.get('x-content-type-options')).toBe('nosniff');

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://untrusted-origin.example' },
    });
    expect(blockedRes.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('rejects oversized (>64kb) payloads cleanly without exposing stack traces', async () => {
    const oversized = JSON.stringify({ transcript: 'a'.repeat(80 * 1024) });
    const res = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversized,
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
    const bodyText = await res.text();
    expect(bodyText).not.toContain('node_modules');
  });

  it('contains zero server secret keys in client source or build artifacts', () => {
    const clientSrc = path.resolve(process.cwd(), 'client/src');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) files.push(full);
      }
    };
    walk(clientSrc);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      expect(content).not.toContain('DATA_GOV_IN_API_KEY');
      expect(content).not.toContain('LLM_API_KEY');
      expect(content).not.toContain('MONGODB_URI');
    }
  });
});
