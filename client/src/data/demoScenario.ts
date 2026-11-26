import {
  CalculateTransactionInput,
  GetApplicableMSPOutput,
  GetMandiPricesOutput,
  SupportedLanguage,
  calculateTransaction,
} from '@mandimitra/shared';
import { ConfirmationFormState } from '../components/ConfirmationCard.js';
import { ClientEvaluationResult } from '../utils/evaluateOffer.js';

export const DEMO_SCENARIO_FORM: ConfirmationFormState = {
  crop: 'Paddy',
  quantity: '40',
  quantityUnit: 'bag',
  kgPerLocalUnit: '50',
  offerPrice: '2300',
  priceUnit: 'per_quintal',
  state: 'Andhra Pradesh',
  district: 'Guntur',
  deductions: [
    {
      id: 'demo-comm',
      label: 'Commission (Sample)',
      type: 'percentage',
      rate: '2',
      isSample: true,
    },
    {
      id: 'demo-hamali',
      label: 'Hamali (Sample)',
      type: 'flat',
      rate: '100',
      isSample: true,
    },
  ],
};

export const DEMO_TRANSCRIPT_BY_LANG: Record<SupportedLanguage, string> = {
  te: 'నా దగ్గర 40 బస్తాల వరి ఉంది, ఒక్కో బస్తా 50 కిలోలు, గుంటూరులో క్వింటాల్‌కు 2300 అడుగుతున్నాడు',
  hi: 'मेरे पास 40 बोरी धान है, एक बोरी 50 किलो की, गुंटूर में 2300 प्रति क्विंटल दे रहा है',
  en: '40 bags of paddy, each bag 50 kg, trader offering 2300 per quintal in Guntur',
};

export function getDemoMandiPrices(): GetMandiPricesOutput {
  const sampleDv = (value: number) => ({
    value,
    unit: 'INR/quintal',
    source: 'Sample Demo Dataset (Not Live Market Data)',
    sourceUrl: null,
    reportingDate: '2026-11-25',
    fetchedAt: null,
    status: 'SAMPLE' as const,
  });

  return {
    crop: 'Paddy',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    records: [
      {
        state: 'Andhra Pradesh',
        district: 'Guntur',
        mandi: 'Guntur APMC (Sample)',
        commodity: 'Paddy',
        variety: 'BPT-5204',
        minPrice: sampleDv(2280),
        modalPrice: sampleDv(2410),
        maxPrice: sampleDv(2520),
      },
      {
        state: 'Andhra Pradesh',
        district: 'Guntur',
        mandi: 'Tenali APMC (Sample)',
        commodity: 'Paddy',
        variety: 'MTU-1010',
        minPrice: sampleDv(2250),
        modalPrice: sampleDv(2390),
        maxPrice: sampleDv(2480),
      },
    ],
    summary: {
      lowestModal: sampleDv(2390),
      highestModal: sampleDv(2410),
      averageModal: sampleDv(2400),
    },
    status: 'SAMPLE',
    message: 'Sample Data — demo scenario only, not live Agmarknet rates.',
  };
}

export function getDemoApplicableMsp(): GetApplicableMSPOutput {
  return {
    crop: 'Paddy',
    season: 'Kharif 2026-27 (Sample)',
    msp: {
      value: 2441,
      unit: 'INR/quintal',
      source: 'Sample Demo Reference (GoI Kharif 2026-27)',
      sourceUrl: 'https://desagri.gov.in/document-category/minimum-support-prices/',
      reportingDate: '2026-10-01',
      fetchedAt: null,
      status: 'SAMPLE',
      reason: 'Sample Data badge active in Demo Mode.',
    },
    notificationTitle: 'Demo Reference — CCEA MSP Kharif 2026-27',
    effectiveDate: '2026-10-01',
    lastVerifiedOn: '2026-11-26',
    disclaimer:
      'MSP is a government reference/procurement price, not a guaranteed local selling price.',
  };
}

export function evaluateDemoTransaction(
  transaction: Omit<CalculateTransactionInput, 'confirmed'>,
  language: SupportedLanguage
): ClientEvaluationResult {
  const calc = calculateTransaction({ confirmed: true, ...transaction });
  const mandiPrices = getDemoMandiPrices();
  const msp = getDemoApplicableMsp();

  const refMandi = 2400;
  const refMsp = 2441;

  const bullets =
    language === 'te'
      ? [
          `[Sample Data] ${calc.crop} ${calc.totalQuintals} క్వింటాళ్లకు మొత్తం విలువ ₹${calc.grossAmountFormatted}.`,
          `నమూనా కోతలు: ₹${calc.totalDeductionsFormatted}. చేతికి వచ్చే నికర మొత్తం: ₹${calc.netPaymentFormatted} (క్వింటాల్‌కు ₹${calc.effectiveNetPricePerQuintal}).`,
          `నమూనా మండీ సగటు (SAMPLE): ₹${refMandi}/క్వింటాల్; ప్రభుత్వ MSP సూచన (SAMPLE): ₹${refMsp}/క్వింటాల్.`,
        ]
      : language === 'hi'
        ? [
            `[Sample Data] ${calc.crop} ${calc.totalQuintals} क्विंटल की कुल कीमत ₹${calc.grossAmountFormatted}।`,
            `नमूना कटौती: ₹${calc.totalDeductionsFormatted}। शुद्ध राशि: ₹${calc.netPaymentFormatted} (₹${calc.effectiveNetPricePerQuintal}/क्विंटल)।`,
            `नमूना मंडी भाव (SAMPLE): ₹${refMandi}/क्विंटल; सरकारी MSP संदर्भ (SAMPLE): ₹${refMsp}/क्विंटल।`,
          ]
        : [
            `[Sample Data] Gross total for ${calc.totalQuintals} quintals of ${calc.crop}: ₹${calc.grossAmountFormatted}.`,
            `Sample deductions: ₹${calc.totalDeductionsFormatted}. Estimated net payment: ₹${calc.netPaymentFormatted} (₹${calc.effectiveNetPricePerQuintal}/qtl).`,
            `Sample mandi reference (SAMPLE): ₹${refMandi}/qtl; Sample MSP reference (SAMPLE): ₹${refMsp}/qtl.`,
          ];

  return {
    calculation: calc,
    mandiPrices,
    msp,
    analysis: {
      offerGrossPerQuintal: calc.effectivePricePerQuintal,
      offerNetPerQuintal: calc.effectiveNetPricePerQuintal,
      mandiComparison: {
        status: 'SAMPLE',
        referenceMandi: 'Guntur APMC (Sample)',
        referenceDistrict: 'Guntur',
        referenceModalPerQuintal: refMandi,
        differenceGrossPerQuintal: Number((calc.effectivePricePerQuintal - refMandi).toFixed(2)),
        differenceNetPerQuintal: Number((calc.effectiveNetPricePerQuintal - refMandi).toFixed(2)),
        percentDifferenceGross: Number(
          (((calc.effectivePricePerQuintal - refMandi) / refMandi) * 100).toFixed(2)
        ),
        caveats: ['Sample Data shown for demonstration only — not live mandi prices.'],
      },
      mspComparison: {
        status: 'SAMPLE',
        mspPerQuintal: refMsp,
        season: 'Kharif 2026-27 (Sample)',
        differenceGrossPerQuintal: Number((calc.effectivePricePerQuintal - refMsp).toFixed(2)),
        differenceNetPerQuintal: Number((calc.effectiveNetPricePerQuintal - refMsp).toFixed(2)),
        percentDifferenceGross: Number(
          (((calc.effectivePricePerQuintal - refMsp) / refMsp) * 100).toFixed(2)
        ),
        disclaimer: msp.disclaimer,
      },
      uncertaintyNotes: ['Demo Mode active: prices and charges are SAMPLE placeholders.'],
      farmerDecisionNote: 'You always make the final decision.',
    },
    explanation: {
      language,
      plainLanguageSummary: bullets.join(' '),
      bulletPoints: bullets,
      referencedNumbersOnly: true,
      disclaimer: msp.disclaimer,
    },
  };
}
