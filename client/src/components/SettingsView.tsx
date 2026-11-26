import React, { useState } from 'react';
import { LogIn, LogOut, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { SupportedLanguage } from '@mandimitra/shared';
import { I18nMessages } from '../i18n/index.js';
import { AuthUser } from '../utils/authClient.js';
import { UserSettings } from '../types/navigation.js';

interface SettingsViewProps {
  settings: UserSettings;
  messages: I18nMessages;
  authUser: AuthUser | null;
  onUpdateSettings: (next: UserSettings) => void;
  onDeleteAllData: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  messages,
  authUser,
  onUpdateSettings,
  onDeleteAllData,
  onOpenAuth,
  onLogout,
}) => {
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const update = (patch: Partial<UserSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
    setStatusNote(messages.settingsPage.saveSuccess);
  };

  return (
    <section aria-labelledby="settings-page-heading" className="space-y-4">
      {/* Account Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {authUser ? (
          <>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  {messages.auth.signedInAs}
                </div>
                <div className="text-base font-extrabold text-slate-900">{authUser.fullName}</div>
                <div className="text-xs text-slate-600">
                  {authUser.email} • {authUser.mobileNumber}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span>{messages.auth.logoutButton}</span>
            </button>
          </>
        ) : (
          <>
            <div>
              <div className="text-base font-bold text-slate-900">{messages.guestBadge}</div>
              <p className="text-xs text-slate-600 mt-0.5">{messages.auth.welcomeSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <LogIn className="h-4 w-4" />
              <span>{messages.auth.signInHeaderButton}</span>
            </button>
          </>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <h2 id="settings-page-heading" className="text-xl font-bold text-slate-900">
          {messages.settingsPage.title}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-lang"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {messages.languageLabel}
            </label>
            <select
              id="settings-lang"
              value={settings.language}
              onChange={(e) => update({ language: e.target.value as SupportedLanguage })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
            >
              <option value="te">తెలుగు (Telugu)</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-speed"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {messages.settingsPage.defaultSpeedLabel}
            </label>
            <select
              id="settings-speed"
              value={settings.defaultTtsRate}
              onChange={(e) => update({ defaultTtsRate: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
            >
              <option value={0.75}>0.75x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-state"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {messages.settingsPage.defaultStateLabel}
            </label>
            <input
              id="settings-state"
              value={settings.defaultState}
              onChange={(e) => update({ defaultState: e.target.value })}
              placeholder="Andhra Pradesh, Telangana..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="settings-district"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {messages.settingsPage.defaultDistrictLabel}
            </label>
            <input
              id="settings-district"
              value={settings.defaultDistrict}
              onChange={(e) => update({ defaultDistrict: e.target.value })}
              placeholder="Guntur, Warangal..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
          </div>
        </div>

        {statusNote && (
          <p role="status" className="text-sm font-semibold text-emerald-800">
            {statusNote}
          </p>
        )}
      </div>

      {/* Privacy & Delete My Data */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-6 space-y-3">
        <h3 className="text-lg font-bold text-emerald-950 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <span>{messages.settingsPage.privacyTitle}</span>
        </h3>
        <p className="text-sm text-slate-800">{messages.settingsPage.privacyBody}</p>
        <button
          type="button"
          onClick={() => {
            onDeleteAllData();
            setStatusNote(messages.settingsPage.deletedSuccess);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-red-400 bg-white px-4 py-2.5 text-sm font-bold text-red-800 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
          <span>{messages.settingsPage.deleteAllButton}</span>
        </button>
      </div>
    </section>
  );
};
