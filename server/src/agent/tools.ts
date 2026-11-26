import { Decimal as DecimalClass } from 'decimal.js';
import { z } from 'zod';
import {
  AnalyzeOfferInput,
  AnalyzeOfferInputSchema,
  AnalyzeOfferOutput,
  AnalyzeOfferOutputSchema,
  CalculateTransactionInput,
  CalculateTransactionInputSchema,
  CalculateTransactionOutput,
  CalculateTransactionOutputSchema,
  ExplainResultInput,
  ExplainResultInputSchema,
  ExplainResultOutput,
  ExplainResultOutputSchema,
  GetApplicableMSPInput,
  GetApplicableMSPInputSchema,
  GetApplicableMSPOutput,
  GetApplicableMSPOutputSchema,
  GetMandiPricesInput,
  GetMandiPricesInputSchema,
  GetMandiPricesOutput,
  GetMandiPricesOutputSchema,
  ParseFarmerRequestInput,
  ParseFarmerRequestInputSchema,
  ParseFarmerRequestOutput,
  ParseFarmerRequestOutputSchema,
  calculateTransaction,
  parseFarmerRequest,
} from '@mandimitra/shared';
import { DeterministicLLMProvider, LLMProvider, assertNoInventedNumbers, collectAllowedNumbers } from '../llm/provider.js';

const Decimal = DecimalClass.clone({ precision: 30, rounding: DecimalClass.ROUND_HALF_UP });

export interface MandiPriceProvider {
  fetchPrices(input: GetMandiPricesInput): Promise<GetMandiPricesOutput>;
}

export interface MspProvider {
  getMSP(input: GetApplicableMSPInput): Promise<GetApplicableMSPOutput>;
}

/**
 * Honest default provider before Stage 3 Agmarknet integration or when live data is absent.
 * Never fabricates fallback numbers (Rule 1 & Section 5).
 */
export const UnavailableMandiPriceProvider: MandiPriceProvider = {
  async fetchPrices(input) {
    return {
      crop: input.crop,
      state: input.state,
      district: input.district ?? null,
      records: [],
      summary: {
        lowestModal: null,
        highestModal: null,
        averageModal: null,
      },
      status: 'UNAVAILABLE',
      message: 'Mandi price data is currently unavailable.',
    };
  },
};

export const UnavailableMspProvider: MspProvider = {
  async getMSP(input) {
    return {
      crop: input.crop,
      season: input.season ?? null,
      msp: {
        value: null,
        unit: 'INR/quintal',
        source: 'Government of India MSP Schedule',
        sourceUrl: null,
        reportingDate: null,
        fetchedAt: null,
        status: 'UNAVAILABLE',
        reason: 'MSP record not loaded or unavailable for this crop.',
      },
      notificationTitle: null,
      effectiveDate: null,
      lastVerifiedOn: null,
      disclaimer:
        'MSP is a government reference/procurement price, not a guaranteed local selling price.',
    };
  },
};

export interface TypedTool<TInputSchema extends z.ZodTypeAny, TOutputSchema extends z.ZodTypeAny> {
  name: string;
  description: string;
  inputSchema: TInputSchema;
  outputSchema: TOutputSchema;
  execute(input: z.input<TInputSchema>): Promise<z.output<TOutputSchema>>;
}

function createTypedTool<TInputSchema extends z.ZodTypeAny, TOutputSchema extends z.ZodTypeAny>(
  name: string,
  description: string,
  inputSchema: TInputSchema,
  outputSchema: TOutputSchema,
  handler: (validatedInput: z.output<TInputSchema>) => Promise<z.output<TOutputSchema>>
): TypedTool<TInputSchema, TOutputSchema> {
  return {
    name,
    description,
    inputSchema,
    outputSchema,
    async execute(rawInput: z.input<TInputSchema>): Promise<z.output<TOutputSchema>> {
      const validatedInput = inputSchema.parse(rawInput);
      const result = await handler(validatedInput);
      return outputSchema.parse(result);
    },
  };
}

function computeOfferComparison(input: AnalyzeOfferInput): AnalyzeOfferOutput {
  const { calculation, mandiPrices, msp } = input;
  const offerGross = new Decimal(calculation.effectivePricePerQuintal);
  const offerNet = new Decimal(calculation.effectiveNetPricePerQuintal);

  const uncertaintyNotes: string[] = [];
  if (calculation.hasSampleDeductions) {
    uncertaintyNotes.push(
      'One or more deductions are sample estimates. Edit them to match your trader.'
    );
  }

  // 1. Mandi Comparison
  const mandiCaveats: string[] = [];
  let referenceMandi: string | null = null;
  let referenceDistrict: string | null = null;
  let refModalVal: number | null = null;
  let mandiDiffGross: number | null = null;
  let mandiDiffNet: number | null = null;
  let mandiPctGross: number | null = null;

  const firstRecord = mandiPrices.records[0];
  const modalSource = mandiPrices.summary.averageModal ?? firstRecord?.modalPrice ?? null;

  if (mandiPrices.status !== 'UNAVAILABLE' && modalSource && modalSource.value !== null) {
    refModalVal = modalSource.value;
    referenceMandi = firstRecord ? firstRecord.mandi : `${mandiPrices.state} average`;
    referenceDistrict = firstRecord ? firstRecord.district : mandiPrices.district;

    const refDec = new Decimal(refModalVal);
    mandiDiffGross = offerGross.minus(refDec).toDecimalPlaces(2).toNumber();
    mandiDiffNet = offerNet.minus(refDec).toDecimalPlaces(2).toNumber();
    if (refDec.gt(0)) {
      mandiPctGross = offerGross
        .minus(refDec)
        .div(refDec)
        .times(100)
        .toDecimalPlaces(2)
        .toNumber();
    }

    if (mandiPrices.status === 'STALE') {
      mandiCaveats.push('Mandi reference data is STALE; check local mandi before deciding.');
    } else if (mandiPrices.status === 'CACHED') {
      mandiCaveats.push('Mandi reference data is from cache; verify current arrivals if possible.');
    } else if (mandiPrices.status === 'SAMPLE') {
      mandiCaveats.push('Mandi reference shown is SAMPLE demo data, not live market rates.');
    }
    mandiCaveats.push('Actual mandi realization depends on crop grade, moisture, and transport cost.');
  } else {
    mandiCaveats.push('Verified mandi price data is unavailable for this query.');
    uncertaintyNotes.push('No verified mandi reference was available to compare against.');
  }

  // 2. MSP Comparison
  let mspVal: number | null = null;
  let mspDiffGross: number | null = null;
  let mspDiffNet: number | null = null;
  let mspPctGross: number | null = null;

  if (msp.msp.status !== 'UNAVAILABLE' && msp.msp.value !== null) {
    mspVal = msp.msp.value;
    const mspDec = new Decimal(mspVal);
    mspDiffGross = offerGross.minus(mspDec).toDecimalPlaces(2).toNumber();
    mspDiffNet = offerNet.minus(mspDec).toDecimalPlaces(2).toNumber();
    if (mspDec.gt(0)) {
      mspPctGross = offerGross
        .minus(mspDec)
        .div(mspDec)
        .times(100)
        .toDecimalPlaces(2)
        .toNumber();
    }
  } else {
    uncertaintyNotes.push('MSP reference data is unavailable or not applicable for this crop.');
  }

  return {
    offerGrossPerQuintal: offerGross.toDecimalPlaces(2).toNumber(),
    offerNetPerQuintal: offerNet.toDecimalPlaces(2).toNumber(),
    mandiComparison: {
      status: mandiPrices.status,
      referenceMandi,
      referenceDistrict,
      referenceModalPerQuintal: refModalVal,
      differenceGrossPerQuintal: mandiDiffGross,
      differenceNetPerQuintal: mandiDiffNet,
      percentDifferenceGross: mandiPctGross,
      caveats: mandiCaveats,
    },
    mspComparison: {
      status: msp.msp.status,
      mspPerQuintal: mspVal,
      season: msp.season,
      differenceGrossPerQuintal: mspDiffGross,
      differenceNetPerQuintal: mspDiffNet,
      percentDifferenceGross: mspPctGross,
      disclaimer:
        'MSP is a government reference/procurement price, not a guaranteed local selling price.',
    },
    uncertaintyNotes,
    farmerDecisionNote:
      'These numbers compare your offer with available references. You decide whether to accept, negotiate, or check another mandi.',
  };
}

export interface AgentToolDependencies {
  mandiProvider?: MandiPriceProvider;
  mspProvider?: MspProvider;
  llmProvider?: LLMProvider;
}

export function createAgentTools(deps: AgentToolDependencies = {}) {
  const mandiProvider = deps.mandiProvider ?? UnavailableMandiPriceProvider;
  const mspProvider = deps.mspProvider ?? UnavailableMspProvider;
  const llmProvider = deps.llmProvider ?? new DeterministicLLMProvider();

  const parseFarmerRequestTool = createTypedTool(
    'parseFarmerRequest',
    'Parse multilingual (Telugu/Hindi/English/mixed) farmer utterance into structured fields with confidence and missing fields.',
    ParseFarmerRequestInputSchema,
    ParseFarmerRequestOutputSchema,
    async (input: ParseFarmerRequestInput): Promise<ParseFarmerRequestOutput> => {
      return parseFarmerRequest(input);
    }
  );

  const calculateTransactionTool = createTypedTool(
    'calculateTransaction',
    'Deterministically calculate gross payment, itemised deductions, and net payment in decimal-safe INR/paise.',
    CalculateTransactionInputSchema,
    CalculateTransactionOutputSchema,
    async (input: CalculateTransactionInput): Promise<CalculateTransactionOutput> => {
      return calculateTransaction(input);
    }
  );

  const getMandiPricesTool = createTypedTool(
    'getMandiPrices',
    'Fetch verified mandi prices with explicit DataStatus provenance; returns UNAVAILABLE when missing.',
    GetMandiPricesInputSchema,
    GetMandiPricesOutputSchema,
    async (input: GetMandiPricesInput): Promise<GetMandiPricesOutput> => {
      return mandiProvider.fetchPrices(input);
    }
  );

  const getApplicableMSPTool = createTypedTool(
    'getApplicableMSP',
    'Retrieve official Government of India MSP reference with source metadata and disclaimer.',
    GetApplicableMSPInputSchema,
    GetApplicableMSPOutputSchema,
    async (input: GetApplicableMSPInput): Promise<GetApplicableMSPOutput> => {
      return mspProvider.getMSP(input);
    }
  );

  const analyzeOfferTool = createTypedTool(
    'analyzeOffer',
    'Compare farmer offer (normalised to ₹/quintal) against mandi prices and MSP without making accept/reject recommendations.',
    AnalyzeOfferInputSchema,
    AnalyzeOfferOutputSchema,
    async (input: AnalyzeOfferInput): Promise<AnalyzeOfferOutput> => {
      return computeOfferComparison(input);
    }
  );

  const explainResultTool = createTypedTool(
    'explainResult',
    'Generate a plain-language explanation in te/hi/en strictly grounded in tool-output numbers.',
    ExplainResultInputSchema,
    ExplainResultOutputSchema,
    async (input: ExplainResultInput): Promise<ExplainResultOutput> => {
      const output = await llmProvider.explainResult(input);
      const allowed = collectAllowedNumbers(input.calculation, input.analysis);
      assertNoInventedNumbers(output.plainLanguageSummary, allowed);
      return output;
    }
  );

  return {
    parseFarmerRequest: parseFarmerRequestTool,
    calculateTransaction: calculateTransactionTool,
    getMandiPrices: getMandiPricesTool,
    getApplicableMSP: getApplicableMSPTool,
    analyzeOffer: analyzeOfferTool,
    explainResult: explainResultTool,
  };
}

export type AgentToolbox = ReturnType<typeof createAgentTools>;
