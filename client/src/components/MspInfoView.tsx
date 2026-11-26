import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { MspCatalog } from '@mandimitra/shared';
import { I18nMessages } from '../i18n/index.js';
import { cacheMspCatalog, getCachedMspCatalog } from '../utils/storage.js';
import { DataStatusBadge } from './ResultsCard.js';

interface MspInfoViewProps {
  messages: I18nMessages;
}

export const MspInfoView: React.FC<MspInfoViewProps> = ({ messages }) => {
  const [catalog, setCatalog] = useState<MspCatalog | null>(null);
  const [cachedTimestamp, setCachedTimestamp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/msp/catalog')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as MspCatalog;
      })
      .then(async (data) => {
        await cacheMspCatalog(data);
        if (!cancelled) {
          setCatalog(data);
          setCachedTimestamp(null);
        }
      })
      .catch(async () => {
        const cached = await getCachedMspCatalog();
        if (!cancelled) {
          if (cached) {
            setCatalog(cached.data);
            setCachedTimestamp(cached.cachedAt);
          } else {
            setError('Official MSP catalog could not be loaded (server unreachable or offline).');
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredEntries = useMemo(() => {
    if (!catalog) return [];
    const q = filterText.trim().toLowerCase();
    if (!q) return catalog.entries;
    return catalog.entries.filter(
      (e) =>
        e.crop.toLowerCase().includes(q) ||
        e.season.toLowerCase().includes(q) ||
        (e.varietyNote?.toLowerCase().includes(q) ?? false)
    );
  }, [catalog, filterText]);

  return (
    <section aria-labelledby="msp-page-heading" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="msp-page-heading" className="text-xl font-bold text-slate-900">
              {messages.mspPage.title}
            </h2>
            {cachedTimestamp && (
              <p className="text-xs font-semibold text-sky-900 mt-0.5">
                Offline cached copy (cached at {new Date(cachedTimestamp).toLocaleString()})
              </p>
            )}
          </div>
          {catalog && <DataStatusBadge status="CACHED" />}
        </div>

        <div
          role="note"
          className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-950 flex items-start gap-2"
        >
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" />
          <span>{messages.mspPage.subtitle}</span>
        </div>

        <div>
          <label htmlFor="msp-filter" className="sr-only">
            {messages.mspPage.filterPlaceholder}
          </label>
          <input
            id="msp-filter"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={messages.mspPage.filterPlaceholder}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-800 flex items-center justify-between gap-2">
            <span>{error}</span>
            <DataStatusBadge status="UNAVAILABLE" />
          </div>
        )}

        {catalog && (
          <div className="space-y-3">
            {filteredEntries.map((entry, idx) => (
              <article
                key={`${entry.crop}-${entry.season}-${idx}`}
                className="rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-bold text-base text-slate-900">
                    {entry.crop}{' '}
                    <span className="text-sm font-semibold text-emerald-800">({entry.season})</span>
                  </div>
                  {entry.varietyNote && (
                    <div className="text-xs text-slate-700">{entry.varietyNote}</div>
                  )}
                  <div className="text-xs text-slate-600">
                    {messages.mspPage.effectiveLabel}: {entry.effectiveDate} •{' '}
                    {messages.mspPage.verifiedLabel}: {entry.lastVerifiedOn}
                  </div>
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 underline"
                  >
                    <span>
                      {messages.mspPage.sourceLinkLabel}: {entry.notificationTitle}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-emerald-800">
                    ₹{entry.pricePerQuintal}/qtl
                  </div>
                  <DataStatusBadge status="CACHED" />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
