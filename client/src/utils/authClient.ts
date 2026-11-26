import { SupportedLanguage } from '@mandimitra/shared';

export interface AuthUser {
  id: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
  user: AuthUser;
  rememberMe: boolean;
}

const SESSION_KEY = 'mandimitra_auth_session_v1';

export function loadSavedAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.user?.id) return null;
    if (parsed.expiresAt && Date.parse(parsed.expiresAt) <= Date.now()) {
      clearSavedAuthSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  if (typeof window === 'undefined') return;
  clearSavedAuthSession();
  const serialized = JSON.stringify(session);
  try {
    if (session.rememberMe) {
      window.localStorage.setItem(SESSION_KEY, serialized);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export interface AuthStatusResult {
  configured: boolean;
  reachable: boolean;
}

export async function fetchAuthStatus(): Promise<AuthStatusResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { configured: false, reachable: false };
  }
  try {
    const res = await fetch('/api/auth/status');
    if (!res.ok) return { configured: false, reachable: true };
    const data = (await res.json()) as { configured?: boolean };
    return { configured: Boolean(data.configured), reachable: true };
  } catch {
    return { configured: false, reachable: false };
  }
}

export type AuthActionResult =
  | { ok: true; session: AuthSession }
  | { ok: false; notConfigured?: boolean; message: string };

export async function loginWithBackend(params: {
  identifier: string;
  password: string;
  rememberMe: boolean;
}): Promise<AuthActionResult> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      user?: AuthUser;
      token?: string;
      expiresAt?: string;
      error?: string;
      message?: string;
    };

    if (res.status === 501 || data.error === 'AUTH_NOT_CONFIGURED') {
      return {
        ok: false,
        notConfigured: true,
        message: data.message ?? 'Account login is not configured yet.',
      };
    }
    if (!res.ok || !data.user || !data.token || !data.expiresAt) {
      return {
        ok: false,
        message: data.message ?? 'Invalid email/mobile number or password.',
      };
    }

    const session: AuthSession = {
      token: data.token,
      expiresAt: data.expiresAt,
      user: data.user,
      rememberMe: params.rememberMe,
    };
    saveAuthSession(session);
    return { ok: true, session };
  } catch {
    return {
      ok: false,
      notConfigured: true,
      message: 'Server unreachable or offline. Please continue in Guest Mode.',
    };
  }
}

export async function registerWithBackend(params: {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  confirmPassword: string;
  preferredLanguage: SupportedLanguage;
}): Promise<AuthActionResult> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      user?: AuthUser;
      token?: string;
      expiresAt?: string;
      error?: string;
      message?: string;
    };

    if (res.status === 501 || data.error === 'AUTH_NOT_CONFIGURED') {
      return {
        ok: false,
        notConfigured: true,
        message: data.message ?? 'Account registration is not configured yet.',
      };
    }
    if (!res.ok || !data.user || !data.token || !data.expiresAt) {
      return {
        ok: false,
        message: data.message ?? 'Could not create account. Please check your details.',
      };
    }

    const session: AuthSession = {
      token: data.token,
      expiresAt: data.expiresAt,
      user: data.user,
      rememberMe: false,
    };
    saveAuthSession(session);
    return { ok: true, session };
  } catch {
    return {
      ok: false,
      notConfigured: true,
      message: 'Server unreachable or offline. Please continue in Guest Mode.',
    };
  }
}

export async function logoutFromBackend(token: string | undefined): Promise<void> {
  clearSavedAuthSession();
  if (!token) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Session already cleared locally
  }
}

export async function verifySessionWithBackend(token: string): Promise<AuthUser | null> {
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: AuthUser };
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function requestForgotPasswordInfo(): Promise<string> {
  try {
    const res = await fetch('/api/auth/forgot-password', { method: 'POST' });
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    return (
      data.message ??
      'Automated OTP password reset is not configured yet. No fake OTP will be sent.'
    );
  } catch {
    return 'Server unreachable. Automated OTP password reset is not configured yet.';
  }
}

export async function syncTransactionToAccount(
  token: string,
  tx: {
    crop: string;
    quantity: number;
    unit: string;
    netPaymentFormatted: string;
    grossAmountFormatted: string;
  }
): Promise<boolean> {
  try {
    const res = await fetch('/api/account/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(tx),
    });
    return res.ok;
  } catch {
    return false;
  }
}
