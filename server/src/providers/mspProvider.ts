import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CROP_DICTIONARY,
  GetApplicableMSPInput,
  GetApplicableMSPOutput,
  MspCatalog,
  MspCatalogSchema,
  MspEntry,
} from '@mandimitra/shared';
import { MspProvider } from '../agent/tools.js';

const MSP_DISCLAIMER =
  'MSP is a government reference/procurement price, not a guaranteed local selling price.';

const MS_PER_DAY = 24 * 3600 * 1000;
const MSP_STALE_VERIFICATION_DAYS = 180;

function defaultMspPath(): string {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(__dirname, '../../../data/msp.json');
}

function normalizeCropName(cropInput: string): string {
  const lower = cropInput.trim().toLowerCase();
  for (const entry of CROP_DICTIONARY) {
    if (entry.canonical.toLowerCase() === lower) {
      return entry.canonical;
    }
    if (entry.aliases.some((a) => a.toLowerCase() === lower)) {
      return entry.canonical;
    }
  }
  return cropInput.trim();
}

export class JsonMspProvider implements MspProvider {
  private readonly catalog: MspCatalog;
  private readonly nowFn: () => number;

  constructor(options: { mspFilePath?: string; catalog?: MspCatalog; nowFn?: () => number } = {}) {
    this.nowFn = options.nowFn ?? (() => Date.now());
    if (options.catalog) {
      this.catalog = MspCatalogSchema.parse(options.catalog);
    } else {
      const targetPath = options.mspFilePath ?? defaultMspPath();
      const raw = fs.readFileSync(targetPath, 'utf-8');
      this.catalog = MspCatalogSchema.parse(JSON.parse(raw));
    }
  }

  getCatalog(): MspCatalog {
    return this.catalog;
  }

  async getMSP(input: GetApplicableMSPInput): Promise<GetApplicableMSPOutput> {
    const canonicalCrop = normalizeCropName(input.crop);
    const matches = this.catalog.entries.filter(
      (e) => e.crop.toLowerCase() === canonicalCrop.toLowerCase()
    );

    if (matches.length === 0) {
      return {
        crop: canonicalCrop,
        season: input.season ?? null,
        msp: {
          value: null,
          unit: 'INR/quintal',
          source: 'Government of India MSP Schedule',
          sourceUrl: null,
          reportingDate: null,
          fetchedAt: this.catalog.updatedAt,
          status: 'UNAVAILABLE',
          reason: `No central Government of India MSP record found for "${canonicalCrop}".`,
        },
        notificationTitle: null,
        effectiveDate: null,
        lastVerifiedOn: null,
        disclaimer: MSP_DISCLAIMER,
      };
    }

    let selected: MspEntry | undefined;
    if (input.season) {
      const targetSeason = input.season.trim().toLowerCase();
      selected = matches.find((m) => m.season.toLowerCase() === targetSeason);
      if (!selected) {
        return {
          crop: canonicalCrop,
          season: input.season,
          msp: {
            value: null,
            unit: 'INR/quintal',
            source: 'Government of India MSP Schedule',
            sourceUrl: null,
            reportingDate: null,
            fetchedAt: this.catalog.updatedAt,
            status: 'UNAVAILABLE',
            reason: `No MSP entry found for "${canonicalCrop}" in season "${input.season}".`,
          },
          notificationTitle: null,
          effectiveDate: null,
          lastVerifiedOn: null,
          disclaimer: MSP_DISCLAIMER,
        };
      }
    } else {
      // Choose most recent season whose effectiveDate <= today (falling back to latest entry if all future)
      const todayIso = new Date(this.nowFn()).toISOString().slice(0, 10);
      const sortedDesc = [...matches].sort((a, b) =>
        b.effectiveDate.localeCompare(a.effectiveDate)
      );
      selected = sortedDesc.find((m) => m.effectiveDate <= todayIso) ?? sortedDesc[0];
    }

    if (!selected) {
      throw new Error('Unexpected empty MSP selection');
    }

    const verifiedMs = Date.parse(selected.lastVerifiedOn);
    const verifiedAgeDays = Number.isFinite(verifiedMs)
      ? (this.nowFn() - verifiedMs) / MS_PER_DAY
      : Infinity;
    const status = verifiedAgeDays > MSP_STALE_VERIFICATION_DAYS ? 'STALE' : 'CACHED';

    return {
      crop: selected.crop,
      season: selected.season,
      msp: {
        value: selected.pricePerQuintal,
        unit: 'INR/quintal',
        source: selected.notificationTitle,
        sourceUrl: selected.url,
        reportingDate: selected.effectiveDate,
        fetchedAt: this.catalog.updatedAt,
        status,
        reason:
          status === 'STALE'
            ? `Last verified on ${selected.lastVerifiedOn} (>180 days ago); verify latest GoI notification.`
            : `Curated official MSP schedule (verified ${selected.lastVerifiedOn}).`,
      },
      notificationTitle: selected.notificationTitle,
      effectiveDate: selected.effectiveDate,
      lastVerifiedOn: selected.lastVerifiedOn,
      disclaimer: MSP_DISCLAIMER,
    };
  }
}
