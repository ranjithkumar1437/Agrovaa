import { z } from 'zod';

/**
 * Five-state data freshness & provenance model required for every external price or MSP value.
 */
export const DataStatusSchema = z.enum([
  'LIVE',
  'CACHED',
  'STALE',
  'SAMPLE',
  'UNAVAILABLE',
]);

export type DataStatus = z.infer<typeof DataStatusSchema>;

/**
 * Canonical data wrapper for any mandi price or MSP value displayed to the farmer.
 * When status is UNAVAILABLE, value MUST be null (never fabricated).
 */
export const DataValueSchema = z
  .object({
    value: z.number().finite().nonnegative().nullable(),
    unit: z.string().min(1),
    source: z.string().min(1),
    sourceUrl: z.string().url().nullable(),
    reportingDate: z.string().nullable(),
    fetchedAt: z.string().nullable(),
    status: DataStatusSchema,
    reason: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'UNAVAILABLE' && data.value !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'UNAVAILABLE data must have value: null (never fabricate a number)',
        path: ['value'],
      });
    }
    if (data.status !== 'UNAVAILABLE' && data.value === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Data with status ${data.status} must include a non-null numeric value`,
        path: ['value'],
      });
    }
  });

export type DataValue = z.infer<typeof DataValueSchema>;

export const SupportedLanguageSchema = z.enum(['te', 'hi', 'en']);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const DetectedLanguageSchema = z.enum(['te', 'hi', 'en', 'mixed']);
export type DetectedLanguage = z.infer<typeof DetectedLanguageSchema>;

const MS_PER_HOUR = 3600 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Parses DD/MM/YYYY (Agmarknet) or YYYY-MM-DD / ISO dates to UTC midnight ms.
 */
export function parseMarketDateToUtcMs(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();

  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const utc = Date.UTC(year, month - 1, day);
    const check = new Date(utc);
    if (
      check.getUTCFullYear() === year &&
      check.getUTCMonth() === month - 1 &&
      check.getUTCDate() === day
    ) {
      return utc;
    }
    return null;
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const utc = Date.UTC(year, month - 1, day);
    const check = new Date(utc);
    if (
      check.getUTCFullYear() === year &&
      check.getUTCMonth() === month - 1 &&
      check.getUTCDate() === day
    ) {
      return utc;
    }
    return null;
  }

  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatDateIsoDay(utcMs: number): string {
  return new Date(utcMs).toISOString().slice(0, 10);
}

/**
 * Section 5 freshness rules:
 * - LIVE: fetched this session & reporting date within 3 days
 * - CACHED: from cache within 24h & reporting date within 3 days
 * - STALE: reporting date older than 3 days, invalid/missing date, or cache older than 24h
 */
export function classifyMarketDataStatus(params: {
  reportingDate: string | null | undefined;
  fetchedAt: string | null | undefined;
  fromCache: boolean;
  isOffline?: boolean;
  nowMs?: number;
}): Exclude<DataStatus, 'SAMPLE' | 'UNAVAILABLE'> {
  const now = params.nowMs ?? Date.now();
  const reportMs = parseMarketDateToUtcMs(params.reportingDate);
  const fetchedMs = params.fetchedAt ? Date.parse(params.fetchedAt) : NaN;

  if (reportMs === null) {
    return 'STALE';
  }

  const reportAgeDays = (now - reportMs) / MS_PER_DAY;
  if (reportAgeDays > 3) {
    return 'STALE';
  }

  if (params.fromCache || params.isOffline) {
    if (!Number.isFinite(fetchedMs) || (now - fetchedMs) / MS_PER_HOUR > 24) {
      return 'STALE';
    }
    return 'CACHED';
  }

  return 'LIVE';
}

