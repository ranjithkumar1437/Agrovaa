import {
  AnalyzeOfferOutput,
  CalculateTransactionInput,
  CalculateTransactionOutput,
  ExplainResultOutput,
  GetApplicableMSPOutput,
  GetMandiPricesOutput,
  ParseFarmerRequestOutput,
  SupportedLanguage,
  calculateTransaction,
  parseFarmerRequest,
} from '@mandimitra/shared';
import {
  cacheApplicableMsp,
  cacheMandiPrices,
  getCachedApplicableMsp,
  getCachedMandiPrices,
} from './storage.js';

export interface ClientEvaluationResult {
  calculation: CalculateTransactionOutput;
  mandiPrices: GetMandiPricesOutput;
  msp: GetApplicableMSPOutput;
  analysis: AnalyzeOfferOutput;
  explanation: ExplainResultOutput;
}

const DISCLAIMER_MAP: Record<SupportedLanguage, string> = {
  en: 'MSP is a government reference/procurement price, not a guaranteed local selling price. The final decision is yours.',
  te: 'MSP అనేది ప్రభుత్వ సూచన/కొనుగోలు ధర మాత్రమే, స్థానిక మార్కెట్‌లో ఖచ్చితంగా వచ్చే ధర కాదు. తుది నిర్ణయం మీదే.',
  hi: 'MSP एक सरकारी संदर्भ/खरीद मूल्य है, स्थानीय बाजार में मिलने वाली पक्की कीमत नहीं है। अंतिम निर्णय आपका है।',
};

function buildOfflineResultWithCache(
  calc: CalculateTransactionOutput,
  language: SupportedLanguage,
  cachedMandi: GetMandiPricesOutput | null,
  cachedMsp: GetApplicableMSPOutput | null,
  state?: string,
  district?: string
): ClientEvaluationResult {
  const mandiPrices: GetMandiPricesOutput = cachedMandi ?? {
    crop: calc.crop,
    state: state?.trim() || 'Unspecified',
    district: district?.trim() || null,
    records: [],
    summary: { lowestModal: null, highestModal: null, averageModal: null },
    status: 'UNAVAILABLE',
    message: 'Offline and no cached mandi data found for this crop/location.',
  };

  const msp: GetApplicableMSPOutput = cachedMsp ?? {
    crop: calc.crop,
    season: null,
    msp: {
      value: null,
      unit: 'INR/quintal',
      source: 'Government of India MSP Schedule',
      sourceUrl: null,
      reportingDate: null,
      fetchedAt: null,
      status: 'UNAVAILABLE',
      reason: 'Offline and no cached MSP entry found for this crop.',
    },
    notificationTitle: null,
    effectiveDate: null,
    lastVerifiedOn: null,
    disclaimer: DISCLAIMER_MAP[language],
  };

  const refMandi = mandiPrices.summary.averageModal?.value ?? null;
  const refMsp = msp.msp.value ?? null;

  const analysis: AnalyzeOfferOutput = {
    offerGrossPerQuintal: calc.effectivePricePerQuintal,
    offerNetPerQuintal: calc.effectiveNetPricePerQuintal,
    mandiComparison: {
      status: mandiPrices.status,
      referenceMandi: mandiPrices.records[0]?.mandi ?? null,
      referenceDistrict: mandiPrices.records[0]?.district ?? mandiPrices.district,
      referenceModalPerQuintal: refMandi,
      differenceGrossPerQuintal:
        refMandi !== null ? Number((calc.effectivePricePerQuintal - refMandi).toFixed(2)) : null,
      differenceNetPerQuintal:
        refMandi !== null
          ? Number((calc.effectiveNetPricePerQuintal - refMandi).toFixed(2))
          : null,
      percentDifferenceGross:
        refMandi !== null && refMandi > 0
          ? Number((((calc.effectivePricePerQuintal - refMandi) / refMandi) * 100).toFixed(2))
          : null,
      caveats:
        mandiPrices.status === 'UNAVAILABLE'
          ? ['Verified mandi price data is unavailable offline without a cached lookup.']
          : [mandiPrices.message],
    },
    mspComparison: {
      status: msp.msp.status,
      mspPerQuintal: refMsp,
      season: msp.season,
      differenceGrossPerQuintal:
        refMsp !== null ? Number((calc.effectivePricePerQuintal - refMsp).toFixed(2)) : null,
      differenceNetPerQuintal:
        refMsp !== null ? Number((calc.effectiveNetPricePerQuintal - refMsp).toFixed(2)) : null,
      percentDifferenceGross:
        refMsp !== null && refMsp > 0
          ? Number((((calc.effectivePricePerQuintal - refMsp) / refMsp) * 100).toFixed(2))
          : null,
      disclaimer: DISCLAIMER_MAP[language],
    },
    uncertaintyNotes: ['Device is offline; any cached market reference is timestamped and never shown as live.'],
    farmerDecisionNote: 'You always make the final decision.',
  };

  const bullets: string[] = [];
  if (language === 'te') {
    bullets.push(
      `మొత్తం విలువ (Gross): ${calc.crop} ${calc.totalQuintals} క్వింటాళ్లకు ₹${calc.grossAmountFormatted}.`
    );
    bullets.push(
      `కోతలు (Deductions): ₹${calc.totalDeductionsFormatted}. చేతికి వచ్చే నికర మొత్తం (Net): ₹${calc.netPaymentFormatted} (క్వింటాల్‌కు నికరంగా ₹${calc.effectiveNetPricePerQuintal}).`
    );
    bullets.push(
      refMandi !== null
        ? `మండీ సూచన ధర (${mandiPrices.status}): ₹${refMandi}/క్వింటాల్.`
        : 'మండీ ధర సమాచారం ప్రస్తుతం అందుబాటులో లేదు (UNAVAILABLE).'
    );
  } else if (language === 'hi') {
    bullets.push(
      `कुल कीमत (Gross): ${calc.crop} ${calc.totalQuintals} क्विंटल के लिए ₹${calc.grossAmountFormatted}।`
    );
    bullets.push(
      `कटौती (Deductions): ₹${calc.totalDeductionsFormatted}। हाथ में मिलने वाली शुद्ध राशि (Net): ₹${calc.netPaymentFormatted} (शुद्ध भाव ₹${calc.effectiveNetPricePerQuintal} प्रति क्विंटल)।`
    );
    bullets.push(
      refMandi !== null
        ? `मंडी संदर्भ भाव (${mandiPrices.status}): ₹${refMandi} प्रति क्विंटल।`
        : 'मंडी भाव अभी उपलब्ध नहीं है (UNAVAILABLE)।'
    );
  } else {
    bullets.push(
      `Gross total for ${calc.totalQuintals} quintals of ${calc.crop}: ₹${calc.grossAmountFormatted}.`
    );
    bullets.push(
      `Total deductions: ₹${calc.totalDeductionsFormatted}. Estimated net payment in hand: ₹${calc.netPaymentFormatted} (₹${calc.effectiveNetPricePerQuintal} net per quintal).`
    );
    bullets.push(
      refMandi !== null
        ? `Mandi reference (${mandiPrices.status}): ₹${refMandi}/quintal.`
        : 'Verified mandi reference is currently unavailable (UNAVAILABLE).'
    );
  }

  return {
    calculation: calc,
    mandiPrices,
    msp,
    analysis,
    explanation: {
      language,
      plainLanguageSummary: bullets.join(' '),
      bulletPoints: bullets,
      referencedNumbersOnly: true,
      disclaimer: DISCLAIMER_MAP[language],
    },
  };
}

export async function parseUtteranceWithFallback(
  transcript: string,
  language: SupportedLanguage
): Promise<ParseFarmerRequestOutput> {
  if (typeof navigator === 'undefined' || navigator.onLine) {
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, language }),
      });
      if (res.ok) {
        return (await res.json()) as ParseFarmerRequestOutput;
      }
    } catch {
      // Fall back to deterministic on-device shared parser
    }
  }
  return parseFarmerRequest({ transcript, language });
}

export async function evaluateOfferWithFallback(params: {
  transaction: Omit<CalculateTransactionInput, 'confirmed'>;
  language: SupportedLanguage;
  state?: string;
  district?: string;
}): Promise<ClientEvaluationResult> {
  const payload = {
    confirmed: true as const,
    language: params.language,
    state: params.state?.trim() || undefined,
    district: params.district?.trim() || undefined,
    transaction: params.transaction,
  };

  if (typeof navigator === 'undefined' || navigator.onLine) {
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const result = (await res.json()) as ClientEvaluationResult;
        if (params.state?.trim()) {
          await cacheMandiPrices(
            result.calculation.crop,
            params.state,
            params.district,
            result.mandiPrices
          );
        }
        await cacheApplicableMsp(result.calculation.crop, result.msp);
        return result;
      }
    } catch {
      // Fall back to deterministic on-device calculator + IndexedDB cache
    }
  }

  const calculation = calculateTransaction({
    confirmed: true,
    ...params.transaction,
  });
  const cachedMandi = params.state?.trim()
    ? await getCachedMandiPrices(calculation.crop, params.state, params.district)
    : null;
  const cachedMsp = await getCachedApplicableMsp(calculation.crop);

  return buildOfflineResultWithCache(
    calculation,
    params.language,
    cachedMandi,
    cachedMsp,
    params.state,
    params.district
  );
}
