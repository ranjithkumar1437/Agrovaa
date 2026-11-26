import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MspCatalogSchema, MspEntrySchema } from '@mandimitra/shared';

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token?.startsWith('--')) {
      const key = token.slice(2);
      const val = argv[i + 1];
      if (val && !val.startsWith('--')) {
        args[key] = val;
        i++;
      }
    }
  }
  return args;
}

export function upsertMspEntry(
  mspFilePath: string,
  entryInput: unknown
): { updatedCount: number; totalEntries: number } {
  const newEntry = MspEntrySchema.parse(entryInput);
  const raw = fs.readFileSync(mspFilePath, 'utf-8');
  const catalog = MspCatalogSchema.parse(JSON.parse(raw));

  const idx = catalog.entries.findIndex(
    (e) =>
      e.crop.toLowerCase() === newEntry.crop.toLowerCase() &&
      e.season.toLowerCase() === newEntry.season.toLowerCase()
  );

  if (idx >= 0) {
    catalog.entries[idx] = newEntry;
  } else {
    catalog.entries.push(newEntry);
  }

  catalog.updatedAt = new Date().toISOString();
  const validated = MspCatalogSchema.parse(catalog);
  fs.writeFileSync(mspFilePath, `${JSON.stringify(validated, null, 2)}\n`, 'utf-8');

  return {
    updatedCount: 1,
    totalEntries: validated.entries.length,
  };
}

if (process.argv[1]?.endsWith('updateMsp.ts')) {
  const args = parseArgs(process.argv.slice(2));
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const targetPath = args.file ?? path.resolve(__dirname, '../../../data/msp.json');

  if (!args.crop || !args.season || !args.price || !args.title || !args.url || !args.effectiveDate) {
    console.error(
      'Usage: npm run msp:update -- --crop "Paddy" --season "Kharif 2026-27" --price 2441 --title "..." --url "https://..." --effectiveDate 2026-10-01 [--verifiedOn YYYY-MM-DD] [--marketingYear 2026-27]'
    );
    process.exit(1);
  }

  const today = new Date().toISOString().slice(0, 10);
  const result = upsertMspEntry(targetPath, {
    crop: args.crop,
    varietyNote: args.varietyNote,
    season: args.season,
    marketingYear: args.marketingYear ?? args.season.replace(/[^\d-]/g, ''),
    pricePerQuintal: Number(args.price),
    notificationTitle: args.title,
    url: args.url,
    effectiveDate: args.effectiveDate,
    lastVerifiedOn: args.verifiedOn ?? today,
  });

  console.log(`Updated MSP catalog (${result.totalEntries} entries) at ${targetPath}`);
}
