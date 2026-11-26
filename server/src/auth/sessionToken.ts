import crypto from 'node:crypto';

export interface SessionTokenPayload {
  sub: string;
  email: string;
  jti: string;
  iat: number;
  exp: number;
}

export class SessionTokenService {
  private readonly secret: Buffer;
  private readonly revokedJtis = new Set<string>();

  constructor(secretInput?: string) {
    const raw = (secretInput ?? process.env.AUTH_SECRET ?? '').trim();
    this.secret = raw ? Buffer.from(raw, 'utf-8') : crypto.randomBytes(32);
  }

  issueToken(params: { userId: string; email: string; rememberMe?: boolean }): {
    token: string;
    expiresAt: string;
  } {
    const nowSec = Math.floor(Date.now() / 1000);
    const ttlSec = params.rememberMe ? 30 * 24 * 3600 : 24 * 3600;
    const payload: SessionTokenPayload = {
      sub: params.userId,
      email: params.email,
      jti: crypto.randomUUID(),
      iat: nowSec,
      exp: nowSec + ttlSec,
    };

    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.secret)
      .update(encodedPayload)
      .digest('base64url');

    return {
      token: `${encodedPayload}.${signature}`,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
    };
  }

  verifyToken(token: string): SessionTokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig) return null;

    const expectedSig = crypto
      .createHmac('sha256', this.secret)
      .update(encodedPayload)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf-8');
    const expectedBuf = Buffer.from(expectedSig, 'utf-8');
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

    try {
      const payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf-8')
      ) as SessionTokenPayload;
      const nowSec = Math.floor(Date.now() / 1000);
      if (!payload.sub || !payload.jti || payload.exp <= nowSec) {
        return null;
      }
      if (this.revokedJtis.has(payload.jti)) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  revokeToken(token: string): void {
    const verified = this.verifyToken(token);
    if (verified) {
      this.revokedJtis.add(verified.jti);
    }
  }
}
