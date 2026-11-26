import React, { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import {
  CROP_DICTIONARY,
  GetMandiPricesOutput,
  STATE_ALIASES,
} from '@mandimitra/shared';
import { I18nMessages } from '../i18n/index.js';
import { getDemoMandiPrices } from '../data/demoScenario.js';
import { cacheMandiPrices, getCachedMandiPrices } from '../utils/storage.js';
import { DataStatusBadge } from './ResultsCard.js';

interface MandiPricesViewProps {
  messages: I18nMessages;
  initialCrop?: string;
  initialState?: string;
  initialDistrict?: string;
  isOnline: boolean;
  isDemoMode?: boolean;
}

export const MandiPricesView: React.FC<MandiPricesViewProps> = ({
  messages,
  initialCrop = 'Paddy',
  initialState = 'Andhra Pradesh',
  initialDistrict = '',
  isOnline,
  isDemoMode = false,
}) => {
  const [crop, setCrop] = useState(initialCrop);
  const [state, setState] = useState(initialState);
  const [district, setDistrict] = useState(initialDistrict);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GetMandiPricesOutput | null>(() =>
    isDemoMode ? getDemoMandiPrices() : null
  );

  useEffect(() => {
    if (isDemoMode) {
      setResult(getDemoMandiPrices());
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (initialCrop) setCrop(initialCrop);
    if (initialState) setState(initialState);
    if (initialDistrict !== undefined) setDistrict(initialDistrict);
  }, [initialCrop, initialState, initialDistrict]);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (isDemoMode) {
      setResult(getDemoMandiPrices());
      return;
    }
    if (!state.trim()) {
      setError(messages.mandiPage.stateRequired);
      return;
    }

    const queryCrop = crop.trim() || 'Paddy';
    const queryState = state.trim();
    const queryDistrict = district.trim() || undefined;

    if (!isOnline) {
      const cached = await getCachedMandiPrices(queryCrop, queryState, queryDistrict);
      setResult(
        cached ?? {
          crop: queryCrop,
          state: queryState,
          district: queryDistrict ?? null,
          records: [],
          summary: { lowestModal: null, highestModal: null, averageModal: null },
          status: 'UNAVAILABLE',
          message: 'Device is offline and no cached mandi data was found for this crop/location.',
        }
      );
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        crop: queryCrop,
        state: queryState,
      });
      if (queryDistrict) params.set('district', queryDistrict);
      const res = await fetch(`/api/mandi-prices?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as GetMandiPricesOutput;
      await cacheMandiPrices(queryCrop, queryState, queryDistrict, data);
      setResult(data);
    } catch {
      const cached = await getCachedMandiPrices(queryCrop, queryState, queryDistrict);
      setResult(
        cached ?? {
          crop: queryCrop,
          state: queryState,
          district: queryDistrict ?? null,
          records: [],
          summary: { lowestModal: null, highestModal: null, averageModal: null },
          status: 'UNAVAILABLE',
          message: 'Could not reach market data service. No fallback price is guessed.',
        }
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="mandi-page-heading" className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div>
          <h2 id="mandi-page-heading" className="text-xl font-bold text-slate-900">
            {messages.mandiPage.title}
          </h2>
          <p className="text-sm text-slate-700 mt-1">{messages.mandiPage.subtitle}</p>
        </div>

        <form onSubmit={(e) => void handleSearch(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="mandi-crop" className="block text-sm font-semibold text-slate-800 mb-1">
              {messages.cropLabel}
            </label>
            <input
              id="mandi-crop"
              list="mandi-crop-list"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
            <datalist id="mandi-crop-list">
              {CROP_DICTIONARY.map((c) => (
                <option key={c.canonical} value={c.canonical} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="mandi-state" className="block text-sm font-semibold text-slate-800 mb-1">
              {messages.stateLabel}
            </label>
            <input
              id="mandi-state"
              list="mandi-state-list"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
            <datalist id="mandi-state-list">
              {STATE_ALIASES.map((s) => (
                <option key={s.canonical} value={s.canonical} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="mandi-district"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {messages.districtLabel}
            </label>
            <input
              id="mandi-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Guntur, Warangal..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? <RefreshCw className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
              <span>{loading ? messages.mandiPage.loading : messages.mandiPage.searchButton}</span>
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>

      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {result.crop} — {result.state}
                {result.district ? ` (${result.district})` : ''}
              </h3>
              <p className="text-sm text-slate-700">{result.message}</p>
            </div>
            <DataStatusBadge status={result.status} />
          </div>

          {result.summary.averageModal && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <div>
                <div className="text-xs font-semibold text-slate-600">Lowest Modal</div>
                <div className="text-lg font-bold text-slate-900">
                  ₹{result.summary.lowestModal?.value ?? '--'}/qtl
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-600">Average Modal</div>
                <div className="text-lg font-extrabold text-emerald-800">
                  ₹{result.summary.averageModal.value}/qtl
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-600">Highest Modal</div>
                <div className="text-lg font-bold text-slate-900">
                  ₹{result.summary.highestModal?.value ?? '--'}/qtl
                </div>
              </div>
            </div>
          )}

          {result.records.length > 0 && (
            <div className="space-y-2">
              {result.records.map((rec, idx) => (
                <div
                  key={`${rec.mandi}-${idx}`}
                  className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {rec.mandi} ({rec.district})
                    </div>
                    <div className="text-xs text-slate-600">
                      {rec.commodity}
                      {rec.variety ? ` • ${rec.variety}` : ''} • Arrival:{' '}
                      {rec.modalPrice.reportingDate ?? 'Unknown'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right text-sm">
                      <div className="font-extrabold text-emerald-800">
                        {messages.mandiPage.modalLabel}: ₹{rec.modalPrice.value}/qtl
                      </div>
                      <div className="text-xs text-slate-600">
                        {messages.mandiPage.minLabel} ₹{rec.minPrice.value} –{' '}
                        {messages.mandiPage.maxLabel} ₹{rec.maxPrice.value}
                      </div>
                    </div>
                    <DataStatusBadge status={rec.modalPrice.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
