import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFarmerRequest } from '@mandimitra/shared';

export interface ParserFixture {
  id: string;
  language: string;
  transcript: string;
  expected: {
    crop?: string | null;
    quantity?: number | null;
    quantityUnit?: string | null;
    kgPerLocalUnit?: number | null;
    offerPrice?: number | null;
    priceUnit?: string | null;
    district?: string | null;
    state?: string | null;
    deductionCount?: number;
    injectionDetected?: boolean;
    readyForConfirmation?: boolean;
    missingContains?: string;
  };
}

export interface EvalSummary {
  totalFixtures: number;
  totalChecks: number;
  passedChecks: number;
  accuracyPercent: number;
  failures: Array<{ id: string; field: string; expected: unknown; actual: unknown }>;
}

export function evaluateParserFixtures(fixturesPath?: string): EvalSummary {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const resolvedPath =
    fixturesPath ?? path.resolve(__dirname, '../../../data/fixtures/parser-utterances.json');

  const raw = fs.readFileSync(resolvedPath, 'utf-8');
  const fixtures: ParserFixture[] = JSON.parse(raw);

  let totalChecks = 0;
  let passedChecks = 0;
  const failures: EvalSummary['failures'] = [];

  for (const fx of fixtures) {
    const out = parseFarmerRequest({
      transcript: fx.transcript,
      language: fx.language === 'mixed' ? 'auto' : (fx.language as 'te' | 'hi' | 'en'),
    });

    const checks: Array<[string, unknown, unknown]> = [];
    if ('crop' in fx.expected) checks.push(['crop', fx.expected.crop, out.fields.crop.value]);
    if ('quantity' in fx.expected)
      checks.push(['quantity', fx.expected.quantity, out.fields.quantity.value]);
    if ('quantityUnit' in fx.expected)
      checks.push(['quantityUnit', fx.expected.quantityUnit, out.fields.quantityUnit.value]);
    if ('kgPerLocalUnit' in fx.expected)
      checks.push(['kgPerLocalUnit', fx.expected.kgPerLocalUnit, out.fields.kgPerLocalUnit.value]);
    if ('offerPrice' in fx.expected)
      checks.push(['offerPrice', fx.expected.offerPrice, out.fields.offerPrice.value]);
    if ('priceUnit' in fx.expected)
      checks.push(['priceUnit', fx.expected.priceUnit, out.fields.priceUnit.value]);
    if ('district' in fx.expected)
      checks.push(['district', fx.expected.district, out.fields.district.value]);
    if ('state' in fx.expected) checks.push(['state', fx.expected.state, out.fields.state.value]);
    if ('deductionCount' in fx.expected)
      checks.push([
        'deductionCount',
        fx.expected.deductionCount,
        out.fields.deductionsMentioned.value.length,
      ]);
    if ('injectionDetected' in fx.expected)
      checks.push(['injectionDetected', fx.expected.injectionDetected, out.injectionDetected]);
    if ('readyForConfirmation' in fx.expected)
      checks.push([
        'readyForConfirmation',
        fx.expected.readyForConfirmation,
        out.readyForConfirmation,
      ]);
    if ('missingContains' in fx.expected && fx.expected.missingContains)
      checks.push([
        'missingContains',
        true,
        out.missingFields.includes(fx.expected.missingContains),
      ]);

    for (const [field, expected, actual] of checks) {
      totalChecks++;
      if (expected === actual) {
        passedChecks++;
      } else {
        failures.push({ id: fx.id, field, expected, actual });
      }
    }
  }

  const accuracyPercent = totalChecks > 0 ? Number(((passedChecks / totalChecks) * 100).toFixed(2)) : 0;

  return {
    totalFixtures: fixtures.length,
    totalChecks,
    passedChecks,
    accuracyPercent,
    failures,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('runParserEval.ts')) {
  const summary = evaluateParserFixtures();
  console.log(
    `Parser Evaluation: ${summary.passedChecks}/${summary.totalChecks} checks passed (${summary.accuracyPercent}%) across ${summary.totalFixtures} utterances.`
  );
  if (summary.failures.length > 0) {
    console.log('Failures:');
    for (const f of summary.failures) {
      console.log(`  - [${f.id}] ${f.field}: expected=${JSON.stringify(f.expected)}, actual=${JSON.stringify(f.actual)}`);
    }
  }
  if (summary.accuracyPercent < 90) {
    process.exitCode = 1;
  }
}
