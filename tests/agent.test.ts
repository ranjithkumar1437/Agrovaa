import { describe, expect, it } from 'vitest';
import { DataValueSchema } from '@mandimitra/shared';
import { MandiMitraAgent, assertNoInventedNumbers } from '@mandimitra/server';

describe('MandiMitraAgent & 6 Zod-validated tools', () => {
  it('enforces DataValue schema invariant (UNAVAILABLE must have value: null)', () => {
    expect(() =>
      DataValueSchema.parse({
        value: 2300,
        unit: 'INR/quintal',
        source: 'Agmarknet',
        sourceUrl: null,
        reportingDate: null,
        fetchedAt: null,
        status: 'UNAVAILABLE',
      })
    ).toThrow();

    expect(() =>
      DataValueSchema.parse({
        value: null,
        unit: 'INR/quintal',
        source: 'Agmarknet',
        sourceUrl: null,
        reportingDate: null,
        fetchedAt: null,
        status: 'LIVE',
      })
    ).toThrow();
  });

  it('runs end-to-end confirmAndEvaluate honestly with UNAVAILABLE default providers (no fabricated data)', async () => {
    const agent = new MandiMitraAgent();

    const parsed = await agent.parseUtterance({
      transcript: '20 quintals paddy at 2300 per quintal in Guntur',
      language: 'en',
    });
    expect(parsed.readyForConfirmation).toBe(true);

    const evaluation = await agent.confirmAndEvaluate({
      confirmed: true,
      language: 'en',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      transaction: {
        crop: parsed.fields.crop.value!,
        quantity: parsed.fields.quantity.value!,
        quantityUnit: parsed.fields.quantityUnit.value!,
        offerPrice: parsed.fields.offerPrice.value!,
        priceUnit: parsed.fields.priceUnit.value!,
      },
    });

    expect(evaluation.calculation.netPayment).toBe(46000);
    expect(evaluation.mandiPrices.status).toBe('UNAVAILABLE');
    expect(evaluation.msp.msp.status).toBe('UNAVAILABLE');
    expect(evaluation.msp.msp.value).toBeNull();
    expect(evaluation.analysis.mandiComparison.referenceModalPerQuintal).toBeNull();
    expect(evaluation.analysis.mspComparison.mspPerQuintal).toBeNull();
    expect(evaluation.analysis.farmerDecisionNote.toLowerCase()).toContain('you decide');
    expect(evaluation.explanation.referencedNumbersOnly).toBe(true);
    expect(evaluation.explanation.disclaimer).toContain('not a guaranteed local selling price');
  });

  it('normalises units and computes mandi + MSP comparisons accurately when verified providers supply data', async () => {
    const agent = new MandiMitraAgent({
      mandiProvider: {
        async fetchPrices(input) {
          return {
            crop: input.crop,
            state: input.state,
            district: input.district ?? null,
            records: [
              {
                state: input.state,
                district: 'Guntur',
                mandi: 'Guntur APMC',
                commodity: 'Paddy',
                variety: 'BPT-5204',
                minPrice: {
                  value: 2250,
                  unit: 'INR/quintal',
                  source: 'Agmarknet / data.gov.in',
                  sourceUrl: 'https://data.gov.in',
                  reportingDate: '2026-11-25',
                  fetchedAt: '2026-11-26T14:00:00Z',
                  status: 'LIVE',
                },
                modalPrice: {
                  value: 2400,
                  unit: 'INR/quintal',
                  source: 'Agmarknet / data.gov.in',
                  sourceUrl: 'https://data.gov.in',
                  reportingDate: '2026-11-25',
                  fetchedAt: '2026-11-26T14:00:00Z',
                  status: 'LIVE',
                },
                maxPrice: {
                  value: 2520,
                  unit: 'INR/quintal',
                  source: 'Agmarknet / data.gov.in',
                  sourceUrl: 'https://data.gov.in',
                  reportingDate: '2026-11-25',
                  fetchedAt: '2026-11-26T14:00:00Z',
                  status: 'LIVE',
                },
              },
            ],
            summary: {
              lowestModal: null,
              highestModal: null,
              averageModal: {
                value: 2400,
                unit: 'INR/quintal',
                source: 'Agmarknet / data.gov.in',
                sourceUrl: 'https://data.gov.in',
                reportingDate: '2026-11-25',
                fetchedAt: '2026-11-26T14:00:00Z',
                status: 'LIVE',
              },
            },
            status: 'LIVE',
            message: '1 verified mandi record found.',
          };
        },
      },
      mspProvider: {
        async getMSP(input) {
          return {
            crop: input.crop,
            season: 'Kharif 2025-26',
            msp: {
              value: 2369,
              unit: 'INR/quintal',
              source: 'CACP / Ministry of Agriculture',
              sourceUrl: 'https://cacp.dacnet.nic.in',
              reportingDate: '2025-05-28',
              fetchedAt: '2026-11-26T14:00:00Z',
              status: 'LIVE',
            },
            notificationTitle: 'MSP for Kharif Crops 2025-26',
            effectiveDate: '2025-10-01',
            lastVerifiedOn: '2026-11-20',
            disclaimer:
              'MSP is a government reference/procurement price, not a guaranteed local selling price.',
          };
        },
      },
    });

    const res = await agent.confirmAndEvaluate({
      confirmed: true,
      language: 'te',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      transaction: {
        crop: 'Paddy',
        quantity: 40,
        quantityUnit: 'bag',
        kgPerLocalUnit: 50,
        offerPrice: 2300,
        priceUnit: 'per_quintal',
        deductions: [{ label: 'Commission', type: 'percentage', rate: 2 }],
      },
    });

    expect(res.calculation.totalQuintals).toBe(20);
    expect(res.calculation.grossAmount).toBe(46000);
    expect(res.calculation.netPayment).toBe(45080);
    expect(res.calculation.effectiveNetPricePerQuintal).toBe(2254);

    // 2300 gross vs 2400 mandi = -100; 2254 net vs 2400 mandi = -146
    expect(res.analysis.mandiComparison.differenceGrossPerQuintal).toBe(-100);
    expect(res.analysis.mandiComparison.differenceNetPerQuintal).toBe(-146);
    // 2300 gross vs 2369 MSP = -69; 2254 net vs 2369 MSP = -115
    expect(res.analysis.mspComparison.differenceGrossPerQuintal).toBe(-69);
    expect(res.analysis.mspComparison.differenceNetPerQuintal).toBe(-115);

    expect(res.explanation.language).toBe('te');
    expect(res.explanation.plainLanguageSummary).toContain('45080.00');
  });

  it('blocks ungrounded numbers hallucinated by an LLM provider', async () => {
    expect(() =>
      assertNoInventedNumbers('Your net payment is ₹46000 and mandi rate is ₹9999.', [46000])
    ).toThrow(/Numeric grounding violation/);
  });

  it('rejects calculateTransaction tool execution when confirmed is not true', async () => {
    const agent = new MandiMitraAgent();
    await expect(
      agent.tools.calculateTransaction.execute({
        confirmed: false as unknown as true,
        crop: 'Paddy',
        quantity: 10,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      })
    ).rejects.toThrow();
  });
});
