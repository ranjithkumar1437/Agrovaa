import React, { useState } from 'react';
import { ExternalLink, Info, Play, Square, Volume2 } from 'lucide-react';
import { DataStatus, SupportedLanguage } from '@mandimitra/shared';
import { I18nMessages } from '../i18n/index.js';
import { ClientEvaluationResult } from '../utils/evaluateOffer.js';
import { VoiceCapabilities } from '../voice/voiceTypes.js';

interface ResultsCardProps {
  evaluation: ClientEvaluationResult;
  language: SupportedLanguage;
  messages: I18nMessages;
  voiceCaps: VoiceCapabilities;
  isSpeakingTts: boolean;
  ttsRate: number;
  onPlayVoice: () => void;
  onStopVoice: () => void;
  onChangeTtsRate: (rate: number) => void;
  onRecalculate?: () => void;
  onCompareMandis?: () => void;
}

const STATUS_BADGE_STYLES: Record<DataStatus, string> = {
  LIVE: 'bg-emerald-100 text-emerald-900 border-emerald-400',
  CACHED: 'bg-sky-100 text-sky-900 border-sky-400',
  STALE: 'bg-amber-100 text-amber-950 border-amber-500',
  SAMPLE: 'bg-purple-100 text-purple-950 border-purple-400',
  UNAVAILABLE: 'bg-slate-200 text-slate-800 border-slate-400',
};

export const DataStatusBadge: React.FC<{ status: DataStatus }> = ({ status }) => (
  <span
    className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide ${STATUS_BADGE_STYLES[status]}`}
  >
    {status === 'SAMPLE' ? 'Sample Data' : status}
  </span>
);

export const ResultsCard: React.FC<ResultsCardProps> = ({
  evaluation,
  messages,
  voiceCaps,
  isSpeakingTts,
  ttsRate,
  onPlayVoice,
  onStopVoice,
  onChangeTtsRate,
  onRecalculate,
  onCompareMandis,
}) => {
  const { calculation, mandiPrices, msp, analysis, explanation } = evaluation;
  const mandiRefModal = analysis.mandiComparison.referenceModalPerQuintal;
  const mspValue = msp.msp.value;
  const [followupNote, setFollowupNote] = useState<string | null>(null);

  const handleBetterMandi = () => {
    const better = mandiPrices.records
      .filter((r) => (r.modalPrice.value ?? 0) > analysis.offerNetPerQuintal)
      .sort((a, b) => (b.modalPrice.value ?? 0) - (a.modalPrice.value ?? 0));

    if (better.length > 0) {
      const top = better[0]!;
      setFollowupNote(
        `Higher verified mandi modal price (${top.modalPrice.status}): ${top.mandi} (${top.district}) at ₹${top.modalPrice.value}/qtl vs your net offer ₹${analysis.offerNetPerQuintal}/qtl. Remember to factor in transport & grade differences.`
      );
    } else if (mandiPrices.status === 'UNAVAILABLE') {
      setFollowupNote(
        `Nearby mandi data is currently UNAVAILABLE (${mandiPrices.message}). Use Compare Mandis to search another district or state.`
      );
    } else {
      setFollowupNote(
        `No fetched mandi record exceeded your net offer of ₹${analysis.offerNetPerQuintal}/qtl. You can broaden your search in Mandi Prices.`
      );
    }
  };

  const handleExplainMsp = () => {
    if (msp.msp.value !== null) {
      setFollowupNote(
        `MSP for ${msp.crop} (${msp.season ?? 'current season'}) is ₹${msp.msp.value}/qtl (Status: ${msp.msp.status}, verified ${msp.lastVerifiedOn ?? 'N/A'}). ${msp.disclaimer}`
      );
    } else {
      setFollowupNote(
        `MSP for ${msp.crop} is UNAVAILABLE (${msp.msp.reason ?? 'not covered under central MSP'}). ${msp.disclaimer}`
      );
    }
  };

  const handleExplainDeductions = () => {
    if (calculation.deductions.length === 0) {
      setFollowupNote(
        `No deductions were entered. Gross payment (₹${calculation.grossAmountFormatted}) equals Net payment (₹${calculation.netPaymentFormatted}).`
      );
      return;
    }
    const items = calculation.deductions
      .map(
        (d) =>
          `${d.label}: ₹${d.calculatedAmountFormatted}${d.isSample ? ` (${d.sampleNotice})` : ''}`
      )
      .join(' | ');
    setFollowupNote(
      `Deductions total ₹${calculation.totalDeductionsFormatted} from ₹${calculation.grossAmountFormatted} gross: ${items}.`
    );
  };

  return (
    <section
      aria-labelledby="results-heading"
      className="rounded-2xl border-2 border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-5"
    >
      <h2 id="results-heading" className="text-xl font-bold text-slate-900">
        {messages.resultsTitle}
      </h2>

      {/* Gross -> Deductions -> Net */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
        <div className="flex items-center justify-between text-base">
          <span className="font-medium text-slate-800">
            {messages.grossAmountLabel} ({calculation.totalQuintals} qtl)
          </span>
          <span className="font-bold text-slate-900">₹{calculation.grossAmountFormatted}</span>
        </div>

        {calculation.deductions.length > 0 && (
          <div className="border-t border-emerald-200 pt-2 space-y-1.5">
            {calculation.deductions.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-slate-700">
                  - {d.label}
                  {d.isSample && (
                    <span className="ml-2 inline-block rounded bg-amber-100 border border-amber-400 px-1.5 py-0.5 text-xs font-semibold text-amber-950">
                      {d.sampleNotice}
                    </span>
                  )}
                </span>
                <span className="font-semibold text-red-700">- ₹{d.calculatedAmountFormatted}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-emerald-200 pt-2 text-base">
          <span className="font-medium text-slate-800">{messages.totalDeductionsLabel}</span>
          <span className="font-semibold text-red-700">- ₹{calculation.totalDeductionsFormatted}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-emerald-700 pt-3">
          <div>
            <div className="text-lg font-bold text-emerald-950">{messages.netPaymentLabel}</div>
            <div className="text-sm text-emerald-900">
              {messages.perQuintalNetLabel}: ₹{calculation.effectiveNetPricePerQuintal}/qtl
            </div>
          </div>
          <div
            data-testid="net-payment-value"
            className="text-2xl sm:text-3xl font-extrabold text-emerald-800"
          >
            ₹{calculation.netPaymentFormatted}
          </div>
        </div>
      </div>

      {/* Plain-language explanation & Voice playback */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Volume2 className="h-5 w-5 text-emerald-700" />
            <span>{messages.voiceOutputTitle}</span>
          </div>

          {voiceCaps.ttsSupported && (
            <div className="flex flex-wrap items-center gap-2">
              {!isSpeakingTts ? (
                <button
                  type="button"
                  onClick={onPlayVoice}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <Play className="h-4 w-4" />
                  <span>{messages.playVoice}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStopVoice}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
                >
                  <Square className="h-4 w-4" />
                  <span>{messages.stopVoice}</span>
                </button>
              )}

              <label className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <span>{messages.speedLabel}</span>
                <select
                  aria-label={messages.speedLabel}
                  value={ttsRate}
                  onChange={(e) => onChangeTtsRate(Number(e.target.value))}
                  className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900"
                >
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                </select>
              </label>
            </div>
          )}
        </div>

        {!voiceCaps.ttsSupported && (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-950"
          >
            {messages.ttsUnavailableBanner}
          </div>
        )}

        <ul className="list-disc pl-5 space-y-1.5 text-base text-slate-800">
          {explanation.bulletPoints.map((pt, idx) => (
            <li key={idx}>{pt}</li>
          ))}
        </ul>
      </div>

      {/* Market & MSP Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Info className="h-5 w-5 text-slate-600" />
              <span>Mandi Price Reference</span>
            </h3>
            <DataStatusBadge status={mandiPrices.status} />
          </div>
          {mandiRefModal !== null ? (
            <div className="space-y-1 text-sm text-slate-800">
              <div className="text-lg font-extrabold text-slate-900">
                ₹{mandiRefModal} / quintal
              </div>
              <div>
                {analysis.mandiComparison.referenceMandi}
                {analysis.mandiComparison.referenceDistrict
                  ? ` (${analysis.mandiComparison.referenceDistrict})`
                  : ''}
              </div>
              {analysis.mandiComparison.differenceNetPerQuintal !== null && (
                <div className="font-semibold">
                  Your net offer vs mandi:{' '}
                  {analysis.mandiComparison.differenceNetPerQuintal >= 0 ? '+' : ''}₹
                  {analysis.mandiComparison.differenceNetPerQuintal}/qtl
                </div>
              )}
              {mandiPrices.summary.averageModal?.reportingDate && (
                <div className="text-xs text-slate-600">
                  Arrival date: {mandiPrices.summary.averageModal.reportingDate}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-700">{mandiPrices.message}</p>
          )}
          {analysis.mandiComparison.caveats.map((c, idx) => (
            <p key={idx} className="text-xs text-slate-600">
              • {c}
            </p>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">MSP Reference</h3>
            <DataStatusBadge status={msp.msp.status} />
          </div>
          {mspValue !== null ? (
            <div className="space-y-1 text-sm text-slate-800">
              <div className="text-lg font-extrabold text-slate-900">
                ₹{mspValue} / quintal
              </div>
              {msp.season && <div className="font-medium text-slate-700">Season: {msp.season}</div>}
              {analysis.mspComparison.differenceNetPerQuintal !== null && (
                <div className="font-semibold">
                  Your net offer vs MSP:{' '}
                  {analysis.mspComparison.differenceNetPerQuintal >= 0 ? '+' : ''}₹
                  {analysis.mspComparison.differenceNetPerQuintal}/qtl
                </div>
              )}
              {msp.msp.sourceUrl && (
                <a
                  href={msp.msp.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 underline"
                >
                  <span>{msp.notificationTitle ?? msp.msp.source}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {msp.lastVerifiedOn && (
                <div className="text-xs text-slate-600">Verified: {msp.lastVerifiedOn}</div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-700">{msp.msp.reason ?? 'MSP not available.'}</p>
          )}
          <p className="text-xs font-semibold text-emerald-900">{msp.disclaimer}</p>
        </div>
      </div>

      {/* Interactive Follow-ups (Section 9) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div className="text-sm font-bold text-slate-800">{messages.followups.title}</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleBetterMandi}
            className="rounded-xl border border-emerald-700 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            {messages.followups.betterMandi}
          </button>
          <button
            type="button"
            onClick={handleExplainMsp}
            className="rounded-xl border border-emerald-700 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            {messages.followups.explainMsp}
          </button>
          <button
            type="button"
            onClick={handleExplainDeductions}
            className="rounded-xl border border-emerald-700 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            {messages.followups.explainDeductions}
          </button>
          {onRecalculate && (
            <button
              type="button"
              onClick={onRecalculate}
              className="rounded-xl border border-slate-400 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              {messages.followups.recalculate}
            </button>
          )}
          {onCompareMandis && (
            <button
              type="button"
              onClick={onCompareMandis}
              className="rounded-xl border border-slate-400 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              {messages.followups.compareMandis}
            </button>
          )}
        </div>

        {followupNote && (
          <div
            role="status"
            className="rounded-xl border border-emerald-300 bg-white p-3 text-sm text-slate-900"
          >
            {followupNote}
          </div>
        )}
      </div>

      <p className="text-xs font-medium text-slate-600">{analysis.farmerDecisionNote}</p>
    </section>
  );
};
