import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MspCatalogSchema,
  MspEntrySchema,
  classifyMarketDataStatus,
} from '@mandimitra/shared';
import {
  AgmarknetMandiPriceProvider,
  JsonMspProvider,
  MandiMitraAgent,
  createApp,
  upsertMspEntry,
} from '@mandimitra/server';
import http from 'node:http';

const MSP_JSON_PATH = path.resolve(process.cwd(), 'data/msp.json');

describe('Curated data/msp.json & JsonMspProvider', () => {
  it('validates every entry in data/msp.json has an official source URL and metadata', () => {
    const raw = fs.readFileSync(MSP_JSON_PATH, 'utf-8');
    const catalog = MspCatalogSchema.parse(JSON.parse(raw));

    expect(catalog.entries.length).toBeGreaterThan(10);
    for (const entry of catalog.entries) {
      expect(entry.url).toMatch(/^https:\/\//);
      expect(entry.notificationTitle.length).toBeGreaterThan(5);
      expect(entry.pricePerQuintal).toBeGreaterThan(0);
    }
  });

  it('rejects any MSP entry lacking a valid source URL', () => {
    expect(() =>
      MspEntrySchema.parse({
        crop: 'Paddy',
        season: 'Kharif 2026-27',
        marketingYear: '2026-27',
        pricePerQuintal: 2441,
        notificationTitle: 'Test',
        url: '',
        effectiveDate: '2026-10-01',
        lastVerifiedOn: '2026-11-26',
      })
    ).toThrow();
  });

  it('resolves Telugu/Hindi/English crop aliases and returns UNAVAILABLE when crop has no MSP', async () => {
    const provider = new JsonMspProvider({
      mspFilePath: MSP_JSON_PATH,
      nowFn: () => Date.UTC(2026, 10, 26),
    });

    const paddyTe = await provider.getMSP({ crop: 'వరి' });
    expect(paddyTe.crop).toBe('Paddy');
    expect(paddyTe.season).toBe('Kharif 2026-27');
    expect(paddyTe.msp.value).toBe(2441);
    expect(paddyTe.msp.status).toBe('CACHED');
    expect(paddyTe.msp.sourceUrl).toMatch(/^https:\/\//);

    const wheatHi = await provider.getMSP({ crop: 'गेहूं', season: 'Rabi 2026-27' });
    expect(wheatHi.msp.value).toBe(2585);
    expect(wheatHi.msp.status).toBe('CACHED');

    const chilli = await provider.getMSP({ crop: 'Chilli' });
    expect(chilli.msp.status).toBe('UNAVAILABLE');
    expect(chilli.msp.value).toBeNull();
  });

  it('marks MSP as STALE if lastVerifiedOn is older than 180 days', async () => {
    const provider = new JsonMspProvider({
      mspFilePath: MSP_JSON_PATH,
      nowFn: () => Date.UTC(2027, 8, 1), // > 180 days after 2026-11-26
    });
    const res = await provider.getMSP({ crop: 'Paddy' });
    expect(res.msp.status).toBe('STALE');
  });

  it('admin upsertMspEntry updates an entry and validates schema', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mandimitra-msp-'));
    const tmpFile = path.join(tmpDir, 'msp.json');
    fs.copyFileSync(MSP_JSON_PATH, tmpFile);

    const out = upsertMspEntry(tmpFile, {
      crop: 'Paddy',
      season: 'Kharif 2026-27',
      marketingYear: '2026-27',
      pricePerQuintal: 2441,
      notificationTitle: 'Updated CCEA Notification',
      url: 'https://desagri.gov.in/document-category/minimum-support-prices/',
      effectiveDate: '2026-10-01',
      lastVerifiedOn: '2026-11-26',
    });
    expect(out.updatedCount).toBe(1);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});

describe('AgmarknetMandiPriceProvider & freshness rules', () => {
  it('classifies LIVE, CACHED, and STALE strictly per Section 5 rules', () => {
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);

    // Within 3 days, fetched this session => LIVE
    expect(
      classifyMarketDataStatus({
        reportingDate: '2026-11-25',
        fetchedAt: new Date(now).toISOString(),
        fromCache: false,
        nowMs: now,
      })
    ).toBe('LIVE');

    // Within 3 days, from cache within 24h => CACHED
    expect(
      classifyMarketDataStatus({
        reportingDate: '2026-11-25',
        fetchedAt: new Date(now - 2 * 3600 * 1000).toISOString(),
        fromCache: true,
        nowMs: now,
      })
    ).toBe('CACHED');

    // Reporting date older than 3 days => STALE even if fetched now
    expect(
      classifyMarketDataStatus({
        reportingDate: '2026-11-20',
        fetchedAt: new Date(now).toISOString(),
        fromCache: false,
        nowMs: now,
      })
    ).toBe('STALE');

    // Cache older than 24h => STALE even if reporting date was within 3 days
    expect(
      classifyMarketDataStatus({
        reportingDate: '2026-11-25',
        fetchedAt: new Date(now - 26 * 3600 * 1000).toISOString(),
        fromCache: true,
        nowMs: now,
      })
    ).toBe('STALE');
  });

  it('fetches, normalises, and caches live Agmarknet responses without mislabeling freshness', async () => {
    let clock = Date.UTC(2026, 10, 26, 12, 0, 0);
    let fetchCount = 0;

    const mockFetch: typeof fetch = async () => {
      fetchCount++;
      return new Response(
        JSON.stringify({
          records: [
            {
              state: 'Andhra Pradesh',
              district: 'Guntur',
              market: 'Guntur',
              commodity: 'Paddy(Dhan)(Common)',
              variety: 'BPT-5204',
              arrival_date: '25/11/2026',
              min_price: '2300',
              modal_price: '2420',
              max_price: '2550',
            },
            {
              state: 'Andhra Pradesh',
              district: 'Guntur',
              market: 'Tenali',
              commodity: 'Paddy(Dhan)(Common)',
              variety: 'MTU-1010',
              arrival_date: '26/11/2026',
              min_price: '2280',
              modal_price: '2380',
              max_price: '2480',
            },
          ],
        }),
        { status: 200 }
      );
    };

    const provider = new AgmarknetMandiPriceProvider({
      apiKey: 'test-key',
      fetchFn: mockFetch,
      nowFn: () => clock,
    });

    const first = await provider.fetchPrices({
      crop: 'Paddy',
      state: 'Andhra Pradesh',
      district: 'Guntur',
    });
    expect(fetchCount).toBe(1);
    expect(first.status).toBe('LIVE');
    expect(first.records).toHaveLength(2);
    expect(first.summary.averageModal?.value).toBe(2400);
    expect(first.summary.averageModal?.reportingDate).toBe('2026-11-26');

    // Second call 1 hour later uses cache => CACHED (never LIVE!)
    clock += 3600 * 1000;
    const second = await provider.fetchPrices({
      crop: 'Paddy',
      state: 'Andhra Pradesh',
      district: 'Guntur',
    });
    expect(fetchCount).toBe(1);
    expect(second.status).toBe('CACHED');
    expect(second.summary.averageModal?.status).toBe('CACHED');
  });

  it('returns UNAVAILABLE on missing API key, empty results, rate limit (429), and schema changes', async () => {
    const noKeyProvider = new AgmarknetMandiPriceProvider({ apiKey: '' });
    const noKeyRes = await noKeyProvider.fetchPrices({ crop: 'Paddy', state: 'Telangana' });
    expect(noKeyRes.status).toBe('UNAVAILABLE');
    expect(noKeyRes.records).toHaveLength(0);
    expect(noKeyRes.summary.averageModal).toBeNull();

    const emptyProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      fetchFn: async () => new Response(JSON.stringify({ records: [] }), { status: 200 }),
    });
    const emptyRes = await emptyProvider.fetchPrices({ crop: 'Paddy', state: 'Telangana' });
    expect(emptyRes.status).toBe('UNAVAILABLE');
    expect(emptyRes.summary.averageModal).toBeNull();

    const rateLimitProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      fetchFn: async () => new Response('Too Many Requests', { status: 429 }),
    });
    const rlRes = await rateLimitProvider.fetchPrices({ crop: 'Paddy', state: 'Telangana' });
    expect(rlRes.status).toBe('UNAVAILABLE');
    expect(rlRes.message).toContain('429');

    const badSchemaProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      fetchFn: async () => new Response(JSON.stringify({ unexpected: true }), { status: 200 }),
    });
    const schemaRes = await badSchemaProvider.fetchPrices({ crop: 'Paddy', state: 'Telangana' });
    expect(schemaRes.status).toBe('UNAVAILABLE');
    expect(schemaRes.message).toMatch(/schema/i);
  });

  it('normalises per-kg offer to per-quintal when comparing against Agmarknet and MSP', async () => {
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);
    const mandiProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      nowFn: () => now,
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            records: [
              {
                state: 'Andhra Pradesh',
                district: 'Guntur',
                market: 'Guntur',
                commodity: 'Paddy(Dhan)(Common)',
                arrival_date: '26/11/2026',
                min_price: '2350',
                modal_price: '2400',
                max_price: '2500',
              },
            ],
          }),
          { status: 200 }
        ),
    });
    const mspProvider = new JsonMspProvider({ mspFilePath: MSP_JSON_PATH, nowFn: () => now });
    const agent = new MandiMitraAgent({ mandiProvider, mspProvider });

    const out = await agent.confirmAndEvaluate({
      confirmed: true,
      language: 'en',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      transaction: {
        crop: 'Paddy',
        quantity: 1000,
        quantityUnit: 'kg',
        offerPrice: 23,
        priceUnit: 'per_kg',
      },
    });

    // 23/kg = 2300/quintal; Mandi modal = 2400 => -100; MSP = 2441 => -141
    expect(out.analysis.offerGrossPerQuintal).toBe(2300);
    expect(out.analysis.mandiComparison.status).toBe('LIVE');
    expect(out.analysis.mandiComparison.differenceGrossPerQuintal).toBe(-100);
    expect(out.analysis.mspComparison.status).toBe('CACHED');
    expect(out.analysis.mspComparison.mspPerQuintal).toBe(2441);
    expect(out.analysis.mspComparison.differenceGrossPerQuintal).toBe(-141);
  });

  it('serves GET /api/msp and GET /api/msp/catalog from Express server', async () => {
    const app = createApp();
    let server!: http.Server;
    let baseUrl = '';
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    try {
      const mspRes = await fetch(`${baseUrl}/api/msp?crop=Paddy`);
      expect(mspRes.status).toBe(200);
      const mspBody = (await mspRes.json()) as { msp: { value: number; sourceUrl: string } };
      expect(mspBody.msp.value).toBe(2441);
      expect(mspBody.msp.sourceUrl).toMatch(/^https:\/\//);

      const catRes = await fetch(`${baseUrl}/api/msp/catalog`);
      expect(catRes.status).toBe(200);
      const catBody = (await catRes.json()) as { entries: unknown[] };
      expect(catBody.entries.length).toBeGreaterThan(10);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('computes MSP comparison for offer below MSP', async () => {
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);
    const mspProvider = new JsonMspProvider({ mspFilePath: MSP_JSON_PATH, nowFn: () => now });
    const mandiProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      nowFn: () => now,
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            records: [
              {
                state: 'Andhra Pradesh',
                district: 'Guntur',
                market: 'Guntur',
                commodity: 'Paddy(Dhan)(Common)',
                arrival_date: '26/11/2026',
                min_price: '2300',
                modal_price: '2420',
                max_price: '2550',
              },
            ],
          }),
          { status: 200 }
        ),
    });
    const agent = new MandiMitraAgent({ mandiProvider, mspProvider });

    const out = await agent.confirmAndEvaluate({
      confirmed: true,
      language: 'en',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      transaction: {
        crop: 'Paddy',
        quantity: 20,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      },
    });

    // Offer ₹2,300/qtl vs MSP ₹2,441/qtl => -₹141/qtl below MSP
    expect(out.analysis.mspComparison.mspPerQuintal).toBe(2441);
    expect(out.analysis.mspComparison.differenceGrossPerQuintal).toBe(-141);
    expect(out.analysis.mspComparison.differenceNetPerQuintal).toBe(-141);
    expect(out.analysis.mspComparison.status).toBe('CACHED');
    // Difference should be negative => below MSP
    expect(out.analysis.mspComparison.differenceNetPerQuintal < 0).toBe(true);
  });

  it('computes MSP comparison for offer at MSP', async () => {
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);
    const mspProvider = new JsonMspProvider({ mspFilePath: MSP_JSON_PATH, nowFn: () => now });
    const mandiProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      nowFn: () => now,
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            records: [
              {
                state: 'Andhra Pradesh',
                district: 'Guntur',
                market: 'Guntur',
                commodity: 'Paddy(Dhan)(Common)',
                arrival_date: '26/11/2026',
                min_price: '2441',
                modal_price: '2441',
                max_price: '2441',
              },
            ],
          }),
          { status: 200 }
        ),
    });
    const agent = new MandiMitraAgent({ mandiProvider, mspProvider });

    const out = await agent.confirmAndEvaluate({
      confirmed: true,
      language: 'en',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      transaction: {
        crop: 'Paddy',
        quantity: 20,
        quantityUnit: 'quintal',
        offerPrice: 2441,
        priceUnit: 'per_quintal',
      },
    });

    // Offer ₹2,441/qtl vs MSP ₹2,441/qtl => 0 difference at MSP
    expect(out.analysis.mspComparison.mspPerQuintal).toBe(2441);
    expect(out.analysis.mspComparison.differenceGrossPerQuintal).toBe(0);
    expect(out.analysis.mspComparison.differenceNetPerQuintal).toBe(0);
    expect(out.analysis.mspComparison.status).toBe('CACHED');
    // Difference should be zero => at MSP
    expect(out.analysis.mspComparison.differenceNetPerQuintal).toBe(0);
  });

  it('computes MSP comparison for offer above MSP', async () => {
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);
    const mspProvider = new JsonMspProvider({ mspFilePath: MSP_JSON_PATH, nowFn: () => now });
    const mandiProvider = new AgmarknetMandiPriceProvider({
      apiKey: 'k',
      nowFn: () => now,
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            records: [
              {
                state: 'Andhra Pradesh',
                district: 'Guntur',
                market: 'Guntur',
                commodity: 'Paddy(Dhan)(Common)',
                arrival_date: '26/11/2026',
                min_price: '2500',
                modal_price: '2550',
                max_price: '2600',
              },
            ],
          }),
          { status: 200 }
        ),
    });
    const agent = new MandiMitraAgent({ mandiProvider, mspProvider });

    const out = await agent.confirmAndEvaluate({
      confirmed: true,
      language: 'en',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      transaction: {
        crop: 'Paddy',
        quantity: 20,
        quantityUnit: 'quintal',
        offerPrice: 2500,
        priceUnit: 'per_quintal',
      },
    });

    // Offer ₹2,500/qtl vs MSP ₹2,441/qtl => +₹59/qtl above MSP
    expect(out.analysis.mspComparison.mspPerQuintal).toBe(2441);
    expect(out.analysis.mspComparison.differenceGrossPerQuintal).toBe(59);
    expect(out.analysis.mspComparison.differenceNetPerQuintal).toBe(59);
    expect(out.analysis.mspComparison.status).toBe('CACHED');
    // Difference should be positive => above MSP
    expect(out.analysis.mspComparison.differenceNetPerQuintal > 0).toBe(true);
  });
});
