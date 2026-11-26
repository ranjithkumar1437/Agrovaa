import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SupportedLanguage } from '@mandimitra/shared';

export interface StoredUserRecord {
  id: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  createdAt: string;
}

export interface StoredAccountTransaction {
  id: string;
  userId: string;
  createdAt: string;
  crop: string;
  quantity: number;
  unit: string;
  netPaymentFormatted: string;
  grossAmountFormatted: string;
}

export function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function toPublicUser(user: StoredUserRecord): PublicUserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    mobileNumber: user.mobileNumber,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    createdAt: user.createdAt,
  };
}

export class UserStore {
  private users: StoredUserRecord[] = [];
  private transactions: StoredAccountTransaction[] = [];
  private readonly persistPath: string | null;

  constructor(persistPath: string | null = null) {
    this.persistPath = persistPath;
    if (this.persistPath && fs.existsSync(this.persistPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.persistPath, 'utf-8')) as {
          users?: StoredUserRecord[];
          transactions?: StoredAccountTransaction[];
        };
        if (Array.isArray(parsed.users)) this.users = parsed.users;
        if (Array.isArray(parsed.transactions)) this.transactions = parsed.transactions;
      } catch {
        this.users = [];
        this.transactions = [];
      }
    }
  }

  private flush(): void {
    if (!this.persistPath) return;
    const dir = path.dirname(this.persistPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      this.persistPath,
      JSON.stringify({ users: this.users, transactions: this.transactions }, null, 2),
      'utf-8'
    );
  }

  findByEmailOrMobile(identifier: string): StoredUserRecord | undefined {
    const trimmed = identifier.trim().toLowerCase();
    const normMobile = normalizeMobile(identifier);
    return this.users.find(
      (u) =>
        u.email.toLowerCase() === trimmed ||
        (normMobile.length >= 10 && u.mobileNumber === normMobile)
    );
  }

  findById(id: string): StoredUserRecord | undefined {
    return this.users.find((u) => u.id === id);
  }

  createUser(input: {
    fullName: string;
    mobileNumber: string;
    email: string;
    preferredLanguage: SupportedLanguage;
    passwordHash: string;
  }): StoredUserRecord {
    const normEmail = input.email.trim().toLowerCase();
    const normMobile = normalizeMobile(input.mobileNumber);

    if (this.users.some((u) => u.email.toLowerCase() === normEmail)) {
      throw new Error('EMAIL_EXISTS');
    }
    if (this.users.some((u) => u.mobileNumber === normMobile)) {
      throw new Error('MOBILE_EXISTS');
    }

    const user: StoredUserRecord = {
      id: `usr_${crypto.randomUUID()}`,
      fullName: input.fullName.trim(),
      mobileNumber: normMobile,
      email: normEmail,
      preferredLanguage: input.preferredLanguage,
      passwordHash: input.passwordHash,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    this.flush();
    return user;
  }

  listTransactionsForUser(userId: string): StoredAccountTransaction[] {
    return this.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  addTransactionForUser(
    userId: string,
    tx: Omit<StoredAccountTransaction, 'id' | 'userId' | 'createdAt'>
  ): StoredAccountTransaction {
    const entry: StoredAccountTransaction = {
      id: `tx_${crypto.randomUUID()}`,
      userId,
      createdAt: new Date().toISOString(),
      ...tx,
    };
    this.transactions.unshift(entry);
    this.flush();
    return entry;
  }
}
