import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { UserStore, createApp, hashPassword, verifyPassword } from '@mandimitra/server';

describe('Authentication backend API & security', () => {
  let server: http.Server;
  let baseUrl = '';
  const userStore = new UserStore(null);

  beforeAll(async () => {
    const app = createApp({ auth: { authEnabled: true, userStore } });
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

  it('hashes passwords with scrypt + unique salts (never plain text)', async () => {
    const h1 = await hashPassword('FarmerPass123!');
    const h2 = await hashPassword('FarmerPass123!');
    expect(h1).toMatch(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(h1).not.toBe(h2);
    expect(h1).not.toContain('FarmerPass123!');
    expect(await verifyPassword('FarmerPass123!', h1)).toBe(true);
    expect(await verifyPassword('WrongPass', h1)).toBe(false);
  });

  it('registers, logs in via email or mobile, protects routes, and revokes token on logout', async () => {
    // Protected route blocked when unauthenticated
    const unauthMe = await fetch(`${baseUrl}/api/auth/me`);
    expect(unauthMe.status).toBe(401);
    const unauthTx = await fetch(`${baseUrl}/api/account/transactions`);
    expect(unauthTx.status).toBe(401);

    // Mismatched passwords rejected
    const badReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Raju',
        mobileNumber: '9876543210',
        email: 'raju@example.com',
        password: 'Password123!',
        confirmPassword: 'DifferentPassword!',
        preferredLanguage: 'te',
      }),
    });
    expect(badReg.status).toBe(400);

    // Successful registration
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Raju Kumar',
        mobileNumber: '9876543210',
        email: 'raju@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        preferredLanguage: 'te',
      }),
    });
    expect(regRes.status).toBe(201);
    const regData = (await regRes.json()) as {
      user: { id: string; fullName: string; preferredLanguage: string };
      token: string;
    };
    expect(regData.user.fullName).toBe('Raju Kumar');
    expect(regData.user.preferredLanguage).toBe('te');

    // Stored record has scrypt hash, never plain text
    const stored = userStore.findByEmailOrMobile('raju@example.com');
    expect(stored?.passwordHash).toMatch(/^scrypt:/);
    expect(stored?.passwordHash).not.toContain('Password123!');

    // Duplicate email rejected with 409
    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Another User',
        mobileNumber: '9123456789',
        email: 'raju@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        preferredLanguage: 'en',
      }),
    });
    expect(dupRes.status).toBe(409);

    // Login using 10-digit mobile number
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: '9876543210',
        password: 'Password123!',
        rememberMe: true,
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginData = (await loginRes.json()) as { token: string };

    // Access protected routes with token
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    expect(meRes.status).toBe(200);

    const saveTxRes = await fetch(`${baseUrl}/api/account/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`,
      },
      body: JSON.stringify({
        crop: 'Paddy',
        quantity: 20,
        unit: 'quintal',
        netPaymentFormatted: '46000.00',
        grossAmountFormatted: '46000.00',
      }),
    });
    expect(saveTxRes.status).toBe(201);

    const listTxRes = await fetch(`${baseUrl}/api/account/transactions`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    expect(listTxRes.status).toBe(200);
    const txList = (await listTxRes.json()) as { transactions: Array<{ crop: string }> };
    expect(txList.transactions[0]?.crop).toBe('Paddy');

    // Logout revokes token
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    expect(logoutRes.status).toBe(200);

    const postLogoutMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    expect(postLogoutMe.status).toBe(401);
  });

  it('never fakes OTP password reset and reports 501 honestly when auth is disabled', async () => {
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, { method: 'POST' });
    expect(forgotRes.status).toBe(501);

    // Disabled auth instance
    const disabledApp = createApp({ auth: { authEnabled: false } });
    let disabledServer!: http.Server;
    let disabledUrl = '';
    await new Promise<void>((resolve) => {
      disabledServer = disabledApp.listen(0, '127.0.0.1', () => {
        const addr = disabledServer.address() as { port: number };
        disabledUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    try {
      const statusRes = await fetch(`${disabledUrl}/api/auth/status`).then((r) => r.json() as Promise<{ configured: boolean }>);
      expect(statusRes.configured).toBe(false);
      const login501 = await fetch(`${disabledUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'a@b.com', password: 'Password123!' }),
      });
      expect(login501.status).toBe(501);
    } finally {
      await new Promise<void>((resolve) => disabledServer.close(() => resolve()));
    }
  });
});
