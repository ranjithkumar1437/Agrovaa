import { z } from 'zod';
import {
  AnalyzeOfferOutput,
  CalculateTransactionInput,
  CalculateTransactionOutput,
  ExplainResultOutput,
  GetApplicableMSPOutput,
  GetMandiPricesOutput,
  ParseFarmerRequestInput,
  ParseFarmerRequestOutput,
  SupportedLanguage,
  SupportedLanguageSchema,
} from '@mandimitra/shared';
import { AgentToolbox, AgentToolDependencies, createAgentTools } from './tools.js';

export const ConfirmAndEvaluateInputSchema = z.object({
  confirmed: z.literal(true),
  language: SupportedLanguageSchema.default('en'),
  state: z.string().trim().min(1).optional(),
  district: z.string().trim().min(1).optional(),
  season: z.string().trim().min(1).optional(),
  transaction: z.object({
    crop: z.string().trim().min(1),
    quantity: z.union([z.number(), z.string()]),
    quantityUnit: z.enum(['kg', 'quintal', 'tonne', 'bag', 'khandi']),
    kgPerLocalUnit: z.union([z.number(), z.string()]).optional(),
    offerPrice: z.union([z.number(), z.string()]),
    priceUnit: z.enum(['per_kg', 'per_quintal', 'per_tonne', 'per_bag', 'per_khandi']),
    deductions: z
      .array(
        z.object({
          id: z.string().optional(),
          label: z.string().trim().min(1),
          type: z.enum(['percentage', 'flat', 'per_quintal', 'per_kg', 'per_bag']),
          rate: z.union([z.number(), z.string()]),
          isSample: z.boolean().optional(),
        })
      )
      .optional(),
  }),
});

export type ConfirmAndEvaluateInput = z.input<typeof ConfirmAndEvaluateInputSchema>;

export interface EvaluationPipelineResult {
  calculation: CalculateTransactionOutput;
  mandiPrices: GetMandiPricesOutput;
  msp: GetApplicableMSPOutput;
  analysis: AnalyzeOfferOutput;
  explanation: ExplainResultOutput;
}

export class MandiMitraAgent {
  public readonly tools: AgentToolbox;

  constructor(deps: AgentToolDependencies = {}) {
    this.tools = createAgentTools(deps);
  }

  /**
   * Step 1: Parse untrusted speech/text into an editable confirmation card draft.
   * Never computes payment before explicit farmer confirmation (Rule 4).
   */
  async parseUtterance(input: ParseFarmerRequestInput): Promise<ParseFarmerRequestOutput> {
    return this.tools.parseFarmerRequest.execute(input);
  }

  /**
   * Step 2: Execute deterministic calculation, verified market/MSP lookups,
   * offer comparison, and plain-language explanation only after explicit confirmation.
   */
  async confirmAndEvaluate(rawInput: ConfirmAndEvaluateInput): Promise<EvaluationPipelineResult> {
    const input = ConfirmAndEvaluateInputSchema.parse(rawInput);
    const language: SupportedLanguage = input.language;

    const calcInput: CalculateTransactionInput = {
      confirmed: input.confirmed,
      ...input.transaction,
    };
    const calculation = await this.tools.calculateTransaction.execute(calcInput);

    let mandiPrices: GetMandiPricesOutput;
    if (input.state) {
      mandiPrices = await this.tools.getMandiPrices.execute({
        crop: calculation.crop,
        state: input.state,
        district: input.district,
      });
    } else {
      mandiPrices = {
        crop: calculation.crop,
        state: 'Unspecified',
        district: input.district ?? null,
        records: [],
        summary: { lowestModal: null, highestModal: null, averageModal: null },
        status: 'UNAVAILABLE',
        message: 'State was not specified; cannot look up local mandi prices.',
      };
    }

    const msp = await this.tools.getApplicableMSP.execute({
      crop: calculation.crop,
      season: input.season,
    });

    const analysis = await this.tools.analyzeOffer.execute({
      calculation,
      mandiPrices,
      msp,
    });

    const explanation = await this.tools.explainResult.execute({
      analysis,
      calculation,
      language,
    });

    return {
      calculation,
      mandiPrices,
      msp,
      analysis,
      explanation,
    };
  }
}
