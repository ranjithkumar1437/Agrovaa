import React from 'react';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import { I18nMessages } from '../i18n/index.js';
import { HistoryItem } from '../types/navigation.js';
import { DataStatusBadge } from './ResultsCard.js';

interface HistoryViewProps {
  items: HistoryItem[];
  messages: I18nMessages;
  onReopen: (item: HistoryItem) => void;
  onClear: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  items,
  messages,
  onReopen,
  onClear,
}) => {
  return (
    <section aria-labelledby="history-page-heading" className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="history-page-heading"
              className="text-xl font-bold text-slate-900 flex items-center gap-2"
            >
              <History className="h-5 w-5 text-emerald-700" />
              <span>{messages.historyPage.title}</span>
            </h2>
            <p className="text-sm text-slate-700 mt-1">{messages.historyPage.subtitle}</p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-bold text-red-800 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              <span>{messages.historyPage.clearButton}</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            {messages.historyPage.empty}
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-bold text-slate-900">
                    {item.evaluation.calculation.crop} • {item.evaluation.calculation.inputQuantity}{' '}
                    {item.evaluation.calculation.inputUnit}
                  </div>
                  <div className="text-sm text-slate-700">
                    Net: <strong className="text-emerald-800">₹{item.evaluation.calculation.netPaymentFormatted}</strong>{' '}
                    (Gross ₹{item.evaluation.calculation.grossAmountFormatted})
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    <DataStatusBadge status={item.evaluation.mandiPrices.status} />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onReopen(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{messages.historyPage.reopenButton}</span>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
