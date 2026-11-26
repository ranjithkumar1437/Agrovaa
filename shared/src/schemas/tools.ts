import { z } from 'zod';
import {
  DataStatusSchema,
  DataValueSchema,
  DetectedLanguageSchema,
  SupportedLanguageSchema,
} from './dataStatus.js';

export const QuantityUnitSchema = z.enum(['kg', 'quintal', 'tonne', 'bag', 'khandi']);
export type QuantityUnit = z.infer<typeof QuantityUnitSchema>;

export const PriceUnitSchema = z.enum([
  'per_kg',
  'per_quintal',
  'per_tonne',
  'per_bag',
  'per_khandi',
]);
export type PriceUnit = z.infer<typeof PriceUnitSchema>;

export const DeductionTypeSchema = z.enum([
  'percentage',
  'flat',
  'per_quintal',
  'per_kg',
  'per_bag',
]);
export type DeductionType = z.infer<typeof DeductionTypeSchema>;

export const DecimalInputSchema = z.union([
  z.number().finite(),
  z
    .string()
    .trim()
    .regex(/^-?\d+(\.\d+)?$/, 'Must be a valid decimal number string'),
]);

export const DeductionInputSchema = z.object({
  id: z.string().min(1).optional(),
  label: z.string().trim().min(1).max(120),
  type: DeductionTypeSchema,
  rate: DecimalInputSchema,
  isSample: z.boolean().optional().default(false),
});
export type DeductionInput = z.infer<typeof DeductionInputSchema>;

// ============================================================================
// Tool 1: parseFarmerRequest
// ============================================================================
export const ParseFarmerRequestInputSchema = z.object({
  transcript: z.string().trim().min(1, 'Transcript cannot be empty').max(2000),
  language: z.union([SupportedLanguageSchema, z.literal('auto')]).optional().default('auto'),
  context: z
    .object({
      state: z.string().trim().max(100).optional(),
      district: z.string().trim().max(100).optional(),
    })
    .optional(),
});
export type ParseFarmerRequestInput = z.infer<typeof ParseFarmerRequestInputSchema>;

const ParsedFieldStringSchema = z.object({
  value: z.string().nullable(),
  rawText: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});

const ParsedFieldNumberSchema = z.object({
  value: z.number().finite().nullable(),
  rawText: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});

export const ParseFarmerRequestOutputSchema = z.object({
  sanitizedTranscript: z.string(),
  detectedLanguage: DetectedLanguageSchema,
  injectionDetected: z.boolean(),
  fields: z.object({
    crop: ParsedFieldStringSchema,
    quantity: ParsedFieldNumberSchema,
    quantityUnit: z.object({
      value: QuantityUnitSchema.nullable(),
      rawText: z.string().nullable(),
      confidence: z.number().min(0).max(1),
    }),
    kgPerLocalUnit: ParsedFieldNumberSchema,
    offerPrice: ParsedFieldNumberSchema,
    priceUnit: z.object({
      value: PriceUnitSchema.nullable(),
      rawText: z.string().nullable(),
      confidence: z.number().min(0).max(1),
    }),
    state: ParsedFieldStringSchema,
    district: ParsedFieldStringSchema,
    mandi: ParsedFieldStringSchema,
    deductionsMentioned: z.object({
      value: z.array(
        z.object({
          label: z.string(),
          type: DeductionTypeSchema,
          rate: z.number().finite().nonnegative(),
        })
      ),
      confidence: z.number().min(0).max(1),
    }),
  }),
  missingFields: z.array(z.string()),
  ambiguousFields: z.array(
    z.object({
      field: z.string(),
      reason: z.string(),
    })
  ),
  clarifyingQuestion: z
    .object({
      field: z.string(),
      questionEn: z.string(),
      questionTe: z.string(),
      questionHi: z.string(),
    })
    .nullable(),
  readyForConfirmation: z.boolean(),
});
export type ParseFarmerRequestOutput = z.infer<typeof ParseFarmerRequestOutputSchema>;

// ============================================================================
// Tool 2: calculateTransaction
// ============================================================================
export const CalculateTransactionInputSchema = z
  .object({
    confirmed: z.literal(true, {
      errorMap: () => ({
        message: 'Transaction fields must be explicitly confirmed before calculation',
      }),
    }),
    crop: z.string().trim().min(1).max(100),
    quantity: DecimalInputSchema,
    quantityUnit: QuantityUnitSchema,
    kgPerLocalUnit: DecimalInputSchema.optional(),
    offerPrice: DecimalInputSchema,
    priceUnit: PriceUnitSchema,
    deductions: z.array(DeductionInputSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    const usesLocalUnit =
      data.quantityUnit === 'bag' ||
      data.quantityUnit === 'khandi' ||
      data.priceUnit === 'per_bag' ||
      data.priceUnit === 'per_khandi';
    const hasPerBagDeduction = (data.deductions ?? []).some((d) => d.type === 'per_bag');

    if ((usesLocalUnit || hasPerBagDeduction) && data.kgPerLocalUnit === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'kgPerLocalUnit is required when using bag or khandi units (never assume weight)',
        path: ['kgPerLocalUnit'],
      });
    }
  });
export type CalculateTransactionInput = z.input<typeof CalculateTransactionInputSchema>;

export const CalculatedDeductionItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: DeductionTypeSchema,
  rate: z.number().finite().nonnegative(),
  calculatedAmount: z.number().finite().nonnegative(),
  calculatedAmountFormatted: z.string(),
  isSample: z.boolean(),
  sampleNotice: z.string().nullable(),
});
export type CalculatedDeductionItem = z.infer<typeof CalculatedDeductionItemSchema>;

export const CalculateTransactionOutputSchema = z.object({
  crop: z.string(),
  inputQuantity: z.number().finite().positive(),
  inputUnit: QuantityUnitSchema,
  kgPerLocalUnit: z.number().finite().positive().nullable(),
  totalKg: z.number().finite().positive(),
  totalQuintals: z.number().finite().positive(),
  totalTonnes: z.number().finite().positive(),
  offerPricePerInputUnit: z.number().finite().positive(),
  priceUnit: PriceUnitSchema,
  effectivePricePerKg: z.number().finite().positive(),
  effectivePricePerQuintal: z.number().finite().positive(),
  grossAmount: z.number().finite().nonnegative(),
  grossAmountFormatted: z.string(),
  grossPaise: z.string(),
  deductions: z.array(CalculatedDeductionItemSchema),
  totalDeductions: z.number().finite().nonnegative(),
  totalDeductionsFormatted: z.string(),
  totalDeductionsPaise: z.string(),
  netPayment: z.number().finite(),
  netPaymentFormatted: z.string(),
  netPaymentPaise: z.string(),
  effectiveNetPricePerQuintal: z.number().finite(),
  effectiveNetPricePerKg: z.number().finite(),
  hasSampleDeductions: z.boolean(),
  warnings: z.array(z.string()),
});
export type CalculateTransactionOutput = z.infer<typeof CalculateTransactionOutputSchema>;

// ============================================================================
// Tool 3: getMandiPrices
// ============================================================================
export const GetMandiPricesInputSchema = z.object({
  crop: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  district: z.string().trim().min(1).max(100).optional(),
});
export type GetMandiPricesInput = z.infer<typeof GetMandiPricesInputSchema>;

export const MandiPriceRecordSchema = z.object({
  state: z.string(),
  district: z.string(),
  mandi: z.string(),
  commodity: z.string(),
  variety: z.string().nullable(),
  minPrice: DataValueSchema,
  modalPrice: DataValueSchema,
  maxPrice: DataValueSchema,
});
export type MandiPriceRecord = z.infer<typeof MandiPriceRecordSchema>;

export const GetMandiPricesOutputSchema = z.object({
  crop: z.string(),
  state: z.string(),
  district: z.string().nullable(),
  records: z.array(MandiPriceRecordSchema),
  summary: z.object({
    lowestModal: DataValueSchema.nullable(),
    highestModal: DataValueSchema.nullable(),
    averageModal: DataValueSchema.nullable(),
  }),
  status: DataStatusSchema,
  message: z.string(),
});
export type GetMandiPricesOutput = z.infer<typeof GetMandiPricesOutputSchema>;

// ============================================================================
// Tool 4: getApplicableMSP
// ============================================================================
export const GetApplicableMSPInputSchema = z.object({
  crop: z.string().trim().min(1).max(100),
  season: z.string().trim().min(1).max(60).optional(),
});
export type GetApplicableMSPInput = z.infer<typeof GetApplicableMSPInputSchema>;

export const GetApplicableMSPOutputSchema = z.object({
  crop: z.string(),
  season: z.string().nullable(),
  msp: DataValueSchema,
  notificationTitle: z.string().nullable(),
  effectiveDate: z.string().nullable(),
  lastVerifiedOn: z.string().nullable(),
  disclaimer: z.string().min(1),
});
export type GetApplicableMSPOutput = z.infer<typeof GetApplicableMSPOutputSchema>;

// ============================================================================
// Tool 5: analyzeOffer
// ============================================================================
export const AnalyzeOfferInputSchema = z.object({
  calculation: CalculateTransactionOutputSchema,
  mandiPrices: GetMandiPricesOutputSchema,
  msp: GetApplicableMSPOutputSchema,
});
export type AnalyzeOfferInput = z.infer<typeof AnalyzeOfferInputSchema>;

export const AnalyzeOfferOutputSchema = z.object({
  offerGrossPerQuintal: z.number().finite().positive(),
  offerNetPerQuintal: z.number().finite(),
  mandiComparison: z.object({
    status: DataStatusSchema,
    referenceMandi: z.string().nullable(),
    referenceDistrict: z.string().nullable(),
    referenceModalPerQuintal: z.number().finite().nonnegative().nullable(),
    differenceGrossPerQuintal: z.number().finite().nullable(),
    differenceNetPerQuintal: z.number().finite().nullable(),
    percentDifferenceGross: z.number().finite().nullable(),
    caveats: z.array(z.string()),
  }),
  mspComparison: z.object({
    status: DataStatusSchema,
    mspPerQuintal: z.number().finite().nonnegative().nullable(),
    season: z.string().nullable(),
    differenceGrossPerQuintal: z.number().finite().nullable(),
    differenceNetPerQuintal: z.number().finite().nullable(),
    percentDifferenceGross: z.number().finite().nullable(),
    disclaimer: z.string().min(1),
  }),
  uncertaintyNotes: z.array(z.string()),
  farmerDecisionNote: z.string().min(1),
});
export type AnalyzeOfferOutput = z.infer<typeof AnalyzeOfferOutputSchema>;

// ============================================================================
// Tool 6: explainResult
// ============================================================================
export const ExplainResultInputSchema = z.object({
  analysis: AnalyzeOfferOutputSchema,
  calculation: CalculateTransactionOutputSchema,
  language: SupportedLanguageSchema,
});
export type ExplainResultInput = z.infer<typeof ExplainResultInputSchema>;

export const ExplainResultOutputSchema = z.object({
  language: SupportedLanguageSchema,
  plainLanguageSummary: z.string().min(1),
  bulletPoints: z.array(z.string().min(1)),
  referencedNumbersOnly: z.literal(true),
  disclaimer: z.string().min(1),
});
export type ExplainResultOutput = z.infer<typeof ExplainResultOutputSchema>;
