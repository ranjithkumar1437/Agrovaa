import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { SupportedLanguage } from '@mandimitra/shared';
import { I18nMessages } from '../../i18n/index.js';
import { MandiMitraLogo } from '../MandiMitraLogo.js';
import {
  AuthSession,
  fetchAuthStatus,
  loginWithBackend,
  registerWithBackend,
  requestForgotPasswordInfo,
} from '../../utils/authClient.js';

export type AuthMode = 'login' | 'register';

interface AuthPortalProps {
  initialMode?: AuthMode;
  language: SupportedLanguage;
  messages: I18nMessages;
  onLanguageChange: (lang: SupportedLanguage) => void;
  onAuthenticated: (session: AuthSession) => void;
  onContinueAsGuest: () => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  initialMode = 'login',
  language,
  messages,
  onLanguageChange,
  onAuthenticated,
  onContinueAsGuest,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Registration state
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(language);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setPreferredLanguage(language);
  }, [language]);

  useEffect(() => {
    let active = true;
    void fetchAuthStatus().then((status) => {
      if (active) {
        setAuthConfigured(status.configured && status.reachable);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setForgotNotice(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotNotice(null);

    if (!identifier.trim()) {
      setError('Please enter your email address or 10-digit mobile number.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    const result = await loginWithBackend({
      identifier: identifier.trim(),
      password: loginPassword,
      rememberMe,
    });
    setLoading(false);

    if (!result.ok) {
      if (result.notConfigured) setAuthConfigured(false);
      setError(result.message);
      return;
    }
    onAuthenticated(result.session);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    const cleanDigits = mobileNumber.replace(/\D/g, '');
    const normalizedDigits =
      cleanDigits.length === 12 && cleanDigits.startsWith('91')
        ? cleanDigits.slice(2)
        : cleanDigits;
    if (!/^\d{10}$/.test(normalizedDigits)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const result = await registerWithBackend({
      fullName: fullName.trim(),
      mobileNumber: normalizedDigits,
      email: email.trim(),
      password: regPassword,
      confirmPassword,
      preferredLanguage,
    });
    setLoading(false);

    if (!result.ok) {
      if (result.notConfigured) setAuthConfigured(false);
      setError(result.message);
      return;
    }
    onLanguageChange(result.session.user.preferredLanguage);
    onAuthenticated(result.session);
  };

  const handleForgotPassword = async () => {
    setError(null);
    const notice = await requestForgotPasswordInfo();
    setForgotNotice(notice);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-100/70 text-slate-900 overflow-x-hidden flex flex-col">
      {/* Top Bar */}
      <div className="mx-auto w-full max-w-6xl px-4 pt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onContinueAsGuest}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-sm font-bold text-emerald-900 shadow-sm hover:bg-emerald-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{messages.auth.backToApp}</span>
        </button>

        <div role="group" aria-label={messages.languageLabel} className="flex items-center gap-1">
          {(
            [
              { code: 'te', label: 'తెలుగు' },
              { code: 'hi', label: 'हिन्दी' },
              { code: 'en', label: 'English' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.code}
              type="button"
              aria-pressed={language === opt.code}
              onClick={() => onLanguageChange(opt.code)}
              className={`rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold transition ${
                language === opt.code
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Split-Screen Auth Container */}
      <div className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 py-5 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-xl border border-emerald-200 bg-white">
          {/* Left Hero Brand Panel */}
          <aside className="lg:col-span-5 relative bg-gradient-to-br from-emerald-950 via-emerald-800 to-emerald-700 text-white p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
            {/* Subtle agricultural contour decoration */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              className="pointer-events-none absolute -bottom-16 -right-16 w-72 h-72 text-emerald-500/20"
              fill="currentColor"
            >
              <circle cx="200" cy="200" r="180" />
              <path d="M40 280 Q140 210 240 270 T390 250 L390 400 L40 400 Z" opacity="0.5" />
            </svg>

            <div className="relative z-10 space-y-5">
              <div className="flex items-center gap-3.5">
                <MandiMitraLogo size="lg" className="drop-shadow-md" />
                <div>
                  <div className="text-2xl font-extrabold tracking-tight">{messages.appTitle}</div>
                  <p className="text-sm text-emerald-100">{messages.tagline}</p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {[messages.auth.heroPoint1, messages.auth.heroPoint2, messages.auth.heroPoint3].map(
                  (pt, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-sm text-emerald-50">
                      <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-emerald-600/60 flex items-center gap-2 text-xs text-emerald-100">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-200" />
              <span>{messages.settingsPage.privacyBody}</span>
            </div>
          </aside>

          {/* Right White Form Card */}
          <main className="lg:col-span-7 p-5 sm:p-8 md:p-10 bg-white transition-all duration-200">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-emerald-50 p-1.5 mb-6 border border-emerald-100">
              <button
                type="button"
                aria-pressed={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`rounded-xl py-2.5 px-3 text-sm sm:text-base font-bold transition ${
                  mode === 'login'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-emerald-800 hover:text-emerald-950'
                }`}
              >
                {messages.auth.loginButton}
              </button>
              <button
                type="button"
                aria-pressed={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`rounded-xl py-2.5 px-3 text-sm sm:text-base font-bold transition ${
                  mode === 'register'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-emerald-800 hover:text-emerald-950'
                }`}
              >
                {messages.auth.createAccountButton}
              </button>
            </div>

            {authConfigured === false && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-950 flex items-start gap-2"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" />
                <span>{messages.auth.notConfiguredBanner}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900 flex items-start gap-2"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-700" />
                <span>{error}</span>
              </div>
            )}

            {forgotNotice && (
              <div
                role="status"
                className="mb-4 rounded-xl border border-sky-300 bg-sky-50 p-3 text-sm font-medium text-sky-950"
              >
                {forgotNotice}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {messages.auth.welcomeTitle}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">{messages.auth.welcomeSubtitle}</p>
                </div>

                <div>
                  <label
                    htmlFor="auth-identifier"
                    className="block text-sm font-semibold text-slate-800 mb-1"
                  >
                    {messages.auth.identifierLabel}
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={messages.auth.identifierPlaceholder}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-login-password"
                    className="block text-sm font-semibold text-slate-800 mb-1"
                  >
                    {messages.auth.passwordLabel}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="auth-login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-12 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                    <button
                      type="button"
                      aria-label={
                        showLoginPassword ? messages.auth.hidePassword : messages.auth.showPassword
                      }
                      onClick={() => setShowLoginPassword((s) => !s)}
                      className="absolute right-1.5 inline-flex items-center justify-center rounded-lg px-2.5 text-slate-600 hover:text-emerald-800"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer min-h-[48px]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-5 w-5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
                    />
                    <span>{messages.auth.rememberMe}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleForgotPassword()}
                    className="text-sm font-semibold text-emerald-800 underline hover:text-emerald-950 px-1"
                  >
                    {messages.auth.forgotPassword}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 focus:outline-none focus:ring-4 focus:ring-emerald-300"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>{messages.auth.loggingIn}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-5 w-5" />
                      <span>{messages.auth.loginButton}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="w-full rounded-xl border-2 border-emerald-700 bg-white px-5 py-3 text-base font-bold text-emerald-800 hover:bg-emerald-50"
                >
                  {messages.auth.continueGuestButton}
                </button>

                <p className="text-center text-sm text-slate-700 pt-1">
                  {messages.auth.noAccountPrompt}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-bold text-emerald-800 underline hover:text-emerald-950"
                  >
                    {messages.auth.goToRegister}
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-3.5">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {messages.auth.registerTitle}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">{messages.auth.registerSubtitle}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-fullname"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      {messages.auth.fullNameLabel}
                    </label>
                    <input
                      id="reg-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={messages.auth.fullNamePlaceholder}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-mobile"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      {messages.auth.mobileLabel}
                    </label>
                    <input
                      id="reg-mobile"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder={messages.auth.mobilePlaceholder}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      {messages.auth.emailLabel}
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={messages.auth.emailPlaceholder}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-language"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      {messages.auth.preferredLanguageLabel}
                    </label>
                    <select
                      id="reg-language"
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    >
                      <option value="te">తెలుగు (Telugu)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      {messages.auth.passwordLabel}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-12 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                      />
                      <button
                        type="button"
                        aria-label={
                          showRegPassword ? messages.auth.hidePassword : messages.auth.showPassword
                        }
                        onClick={() => setShowRegPassword((s) => !s)}
                        className="absolute right-1.5 inline-flex items-center justify-center rounded-lg px-2.5 text-slate-600 hover:text-emerald-800"
                      >
                        {showRegPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm-password"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      {messages.auth.confirmPasswordLabel}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="reg-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-12 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                      />
                      <button
                        type="button"
                        aria-label={
                          showConfirmPassword
                            ? messages.auth.hidePassword
                            : messages.auth.showPassword
                        }
                        onClick={() => setShowConfirmPassword((s) => !s)}
                        className="absolute right-1.5 inline-flex items-center justify-center rounded-lg px-2.5 text-slate-600 hover:text-emerald-800"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 focus:outline-none focus:ring-4 focus:ring-emerald-300"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>{messages.auth.creatingAccount}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-5 w-5" />
                      <span>{messages.auth.createAccountButton}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="w-full rounded-xl border-2 border-emerald-700 bg-white px-5 py-3 text-base font-bold text-emerald-800 hover:bg-emerald-50"
                >
                  {messages.auth.continueGuestButton}
                </button>

                <p className="text-center text-sm text-slate-700 pt-1">
                  {messages.auth.haveAccountPrompt}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-emerald-800 underline hover:text-emerald-950"
                  >
                    {messages.auth.goToLogin}
                  </button>
                </p>
              </form>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
