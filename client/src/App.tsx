import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  HelpCircle,
  History as HistoryIcon,
  Home as HomeIcon,
  LogIn,
  LogOut,
  Mic,
  MicOff,
  Send,
  Settings as SettingsIcon,
  Store,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import {
  CalculatorError,
  ParseFarmerRequestOutput,
  SupportedLanguage,
} from '@mandimitra/shared';
import { AuthMode, AuthPortal } from './components/auth/AuthPortal.js';
import { ConfirmationCard, ConfirmationFormState } from './components/ConfirmationCard.js';
import { HistoryView } from './components/HistoryView.js';
import { MandiMitraLogo } from './components/MandiMitraLogo.js';
import { MandiPricesView } from './components/MandiPricesView.js';
import { MspInfoView } from './components/MspInfoView.js';
import { ResultsCard } from './components/ResultsCard.js';
import { SettingsView } from './components/SettingsView.js';
import { getMessages } from './i18n/index.js';
import { HistoryItem, TabId, UserSettings } from './types/navigation.js';
import {
  AuthSession,
  clearSavedAuthSession,
  loadSavedAuthSession,
  logoutFromBackend,
  syncTransactionToAccount,
  verifySessionWithBackend,
} from './utils/authClient.js';
import {
  ClientEvaluationResult,
  evaluateOfferWithFallback,
  parseUtteranceWithFallback,
} from './utils/evaluateOffer.js';
import {
  DEFAULT_SETTINGS,
  deleteAllUserData,
  loadHistory,
  loadHistoryAsync,
  loadUserSettings,
  loadUserSettingsAsync,
  saveHistory,
  saveUserSettings,
} from './utils/storage.js';
import {
  DEMO_SCENARIO_FORM,
  DEMO_TRANSCRIPT_BY_LANG,
  evaluateDemoTransaction,
} from './data/demoScenario.js';
import { detectVoiceCapabilities } from './voice/voiceManager.js';
import { CloudVoiceStatus, SttAdapter, TtsAdapter } from './voice/voiceTypes.js';
import { WebSpeechSttAdapter, WebSpeechTtsAdapter } from './voice/webSpeechAdapters.js';

export interface AppProps {
  sttAdapter?: SttAdapter;
  ttsAdapter?: TtsAdapter;
  initialScreen?: 'dashboard' | 'login' | 'register';
}

function resolveInitialAuthScreen(
  propScreen?: 'dashboard' | 'login' | 'register'
): AuthMode | null {
  if (propScreen === 'login' || propScreen === 'register') return propScreen;
  if (typeof window !== 'undefined') {
    const hash = window.location.hash.toLowerCase();
    if (hash === '#login' || hash === '#/login') return 'login';
    if (hash === '#register' || hash === '#/register') return 'register';
  }
  return null;
}

function createEmptyForm(settings: UserSettings): ConfirmationFormState {
  return {
    crop: '',
    quantity: '',
    quantityUnit: '',
    kgPerLocalUnit: '',
    offerPrice: '',
    priceUnit: '',
    state: settings.defaultState,
    district: settings.defaultDistrict,
    deductions: [],
  };
}

function parsedToFormState(
  parsed: ParseFarmerRequestOutput,
  settings: UserSettings
): ConfirmationFormState {
  return {
    crop: parsed.fields.crop.value ?? '',
    quantity: parsed.fields.quantity.value !== null ? String(parsed.fields.quantity.value) : '',
    quantityUnit: parsed.fields.quantityUnit.value ?? '',
    kgPerLocalUnit:
      parsed.fields.kgPerLocalUnit.value !== null ? String(parsed.fields.kgPerLocalUnit.value) : '',
    offerPrice: parsed.fields.offerPrice.value !== null ? String(parsed.fields.offerPrice.value) : '',
    priceUnit: parsed.fields.priceUnit.value ?? '',
    state: parsed.fields.state.value ?? settings.defaultState,
    district: parsed.fields.district.value ?? settings.defaultDistrict,
    deductions: parsed.fields.deductionsMentioned.value.map((d, i) => ({
      id: `parsed-ded-${i}`,
      label: d.label,
      type: d.type,
      rate: String(d.rate),
      isSample: false,
    })),
  };
}

export const App: React.FC<AppProps> = ({ sttAdapter, ttsAdapter, initialScreen }) => {
  const sttRef = useRef<SttAdapter>(sttAdapter ?? new WebSpeechSttAdapter());
  const ttsRef = useRef<TtsAdapter>(ttsAdapter ?? new WebSpeechTtsAdapter());
  const confirmSectionRef = useRef<HTMLDivElement | null>(null);

  const [authScreen, setAuthScreen] = useState<AuthMode | null>(() =>
    resolveInitialAuthScreen(initialScreen)
  );
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    loadSavedAuthSession()
  );

  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings());
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [voicesVersion, setVoicesVersion] = useState(0);
  const [cloudVoiceStatus, setCloudVoiceStatus] = useState<CloudVoiceStatus | undefined>(undefined);

  const [isListening, setIsListening] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const [transcriptInput, setTranscriptInput] = useState('');
  const [parsedResult, setParsedResult] = useState<ParseFarmerRequestOutput | null>(null);

  const [form, setForm] = useState<ConfirmationFormState>(() => createEmptyForm(settings));
  const [hasConfirmedCard, setHasConfirmedCard] = useState(false);
  const [isDirtySinceCalc, setIsDirtySinceCalc] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ClientEvaluationResult | null>(null);

  const [isSpeakingTts, setIsSpeakingTts] = useState(false);
  const [ttsRate, setTtsRate] = useState<number>(settings.defaultTtsRate);

  const language = settings.language;
  const messages = useMemo(() => getMessages(language), [language]);

  useEffect(() => {
    let mounted = true;
    void loadUserSettingsAsync().then((loaded) => {
      if (mounted) {
        setSettings(loaded);
        setTtsRate(loaded.defaultTtsRate);
      }
    });
    void loadHistoryAsync().then((loaded) => {
      if (mounted && loaded.length > 0) {
        setHistory(loaded);
      }
    });

    const savedSession = loadSavedAuthSession();
    if (savedSession && (typeof navigator === 'undefined' || navigator.onLine)) {
      void verifySessionWithBackend(savedSession.token).then((verifiedUser) => {
        if (!mounted) return;
        if (!verifiedUser) {
          clearSavedAuthSession();
          setAuthSession(null);
        }
      });
    }

    if (typeof navigator === 'undefined' || navigator.onLine) {
      fetch('/api/voice/capabilities')
        .then((res) => (res.ok ? (res.json() as Promise<CloudVoiceStatus>) : null))
        .then((caps) => {
          if (mounted && caps) setCloudVoiceStatus(caps);
        })
        .catch(() => {
          // Ignore when backend isn't reachable
        });
    }

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    const onVoicesChanged = () => setVoicesVersion((v) => v + 1);
    if (synth && typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', onVoicesChanged);
    }

    return () => {
      mounted = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (synth && typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', onVoicesChanged);
      }
      sttRef.current.stop();
      ttsRef.current.stop();
    };
  }, []);

  const voiceCaps = useMemo(
    () => detectVoiceCapabilities(language, sttRef.current, ttsRef.current, cloudVoiceStatus),
    [language, voicesVersion, cloudVoiceStatus]
  );

  const updateSettings = (next: UserSettings) => {
    setSettings(next);
    setTtsRate(next.defaultTtsRate);
    saveUserSettings(next);
  };

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    sttRef.current.stop();
    ttsRef.current.stop();
    setIsListening(false);
    setIsSpeakingTts(false);
    updateSettings({ ...settings, language: nextLang });
  };

  const runParse = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setValidationError(null);
    const parsed = await parseUtteranceWithFallback(trimmed, language);
    setParsedResult(parsed);
    setForm(parsedToFormState(parsed, settings));
    setHasConfirmedCard(true);
    setEvaluation(null);
    setIsDirtySinceCalc(false);
    if (activeTab === 'home') {
      setActiveTab('voice');
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      sttRef.current.stop();
      setIsListening(false);
      return;
    }

    setSttError(null);
    setIsListening(true);
    sttRef.current.start(language, {
      onInterim: (interim) => {
        setTranscriptInput(interim);
      },
      onFinal: (finalText) => {
        setTranscriptInput(finalText);
        void runParse(finalText);
      },
      onError: (_code, msg) => {
        setSttError(msg);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
  };

  const handleFormChange = (next: ConfirmationFormState) => {
    setForm(next);
    setValidationError(null);
    if (evaluation) {
      setIsDirtySinceCalc(true);
    }
  };

  const handleConfirmAndCalculate = async () => {
    setValidationError(null);

    if (!form.crop.trim()) {
      setValidationError('Please enter or select the crop name.');
      return;
    }
    if (!form.quantity || Number(form.quantity) <= 0) {
      setValidationError('Quantity must be greater than zero.');
      return;
    }
    if (!form.quantityUnit) {
      setValidationError('Please confirm the quantity unit.');
      return;
    }
    const usesLocalUnit =
      form.quantityUnit === 'bag' ||
      form.quantityUnit === 'khandi' ||
      form.priceUnit === 'per_bag' ||
      form.priceUnit === 'per_khandi' ||
      form.deductions.some((d) => d.type === 'per_bag');

    if (usesLocalUnit && (!form.kgPerLocalUnit || Number(form.kgPerLocalUnit) <= 0)) {
      setValidationError(
        'Please enter exact kg per bag/khandi (we never guess local unit weight).'
      );
      return;
    }
    if (!form.offerPrice || Number(form.offerPrice) <= 0) {
      setValidationError('Offered price must be greater than zero.');
      return;
    }
    if (!form.priceUnit) {
      setValidationError(
        'Please select the price unit (per quintal, per kg, per bag, etc.) before calculating.'
      );
      return;
    }

    try {
      const txInput = {
        crop: form.crop.trim(),
        quantity: form.quantity,
        quantityUnit: form.quantityUnit,
        kgPerLocalUnit: form.kgPerLocalUnit ? form.kgPerLocalUnit : undefined,
        offerPrice: form.offerPrice,
        priceUnit: form.priceUnit,
        deductions: form.deductions.map((d) => ({
          id: d.id,
          label: d.label.trim() || 'Deduction',
          type: d.type,
          rate: d.rate || '0',
          isSample: d.isSample,
        })),
      };

      const result = isDemoMode
        ? evaluateDemoTransaction(txInput, language)
        : await evaluateOfferWithFallback({
            language,
            state: form.state,
            district: form.district,
            transaction: txInput,
          });
      setEvaluation(result);
      setIsDirtySinceCalc(false);

      if (!isDemoMode) {
        const newEntry: HistoryItem = {
          id: `hist-${Date.now()}`,
          createdAt: new Date().toISOString(),
          language,
          form: { ...form },
          evaluation: result,
        };
        const updatedHistory = [newEntry, ...history].slice(0, 50);
        setHistory(updatedHistory);
        saveHistory(updatedHistory);

        if (authSession) {
          void syncTransactionToAccount(authSession.token, {
            crop: result.calculation.crop,
            quantity: result.calculation.inputQuantity,
            unit: result.calculation.inputUnit,
            netPaymentFormatted: result.calculation.netPaymentFormatted,
            grossAmountFormatted: result.calculation.grossAmountFormatted,
          });
        }
      }
    } catch (err) {
      if (err instanceof CalculatorError) {
        setValidationError(err.message);
      } else {
        setValidationError('Could not calculate. Please check all numbers and units.');
      }
    }
  };

  const handleLogout = async () => {
    const token = authSession?.token;
    setAuthSession(null);
    await logoutFromBackend(token);
  };

  if (authScreen) {
    return (
      <AuthPortal
        initialMode={authScreen}
        language={language}
        messages={messages}
        onLanguageChange={handleLanguageChange}
        onAuthenticated={(session) => {
          setAuthSession(session);
          setAuthScreen(null);
          if (typeof window !== 'undefined' && window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
        onContinueAsGuest={() => {
          setAuthScreen(null);
          if (typeof window !== 'undefined' && window.location.hash) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />
    );
  }

  const handleStartDemoMode = () => {
    setIsDemoMode(true);
    setTranscriptInput(DEMO_TRANSCRIPT_BY_LANG[language]);
    setParsedResult(null);
    setForm(DEMO_SCENARIO_FORM);
    setHasConfirmedCard(true);
    setEvaluation(null);
    setIsDirtySinceCalc(false);
    setValidationError(null);
    setActiveTab('voice');
  };

  const handleExitDemoMode = () => {
    setIsDemoMode(false);
    setTranscriptInput('');
    setParsedResult(null);
    setForm(createEmptyForm(settings));
    setEvaluation(null);
    setHasConfirmedCard(false);
    setIsDirtySinceCalc(false);
    setValidationError(null);
  };

  const handlePlayVoice = () => {
    if (!evaluation) return;
    ttsRef.current.speak(
      `${evaluation.explanation.plainLanguageSummary} ${evaluation.explanation.disclaimer}`,
      language,
      ttsRate,
      {
        onStart: () => setIsSpeakingTts(true),
        onEnd: () => setIsSpeakingTts(false),
        onError: () => setIsSpeakingTts(false),
      }
    );
  };

  const handleStopVoice = () => {
    ttsRef.current.stop();
    setIsSpeakingTts(false);
  };

  const handleOpenCalculatorTab = () => {
    setHasConfirmedCard(true);
    setActiveTab('calculator');
  };

  const handleReopenHistory = (item: HistoryItem) => {
    setIsDemoMode(false);
    setForm(item.form);
    setEvaluation(item.evaluation);
    setHasConfirmedCard(true);
    setIsDirtySinceCalc(false);
    setActiveTab('calculator');
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  const handleDeleteAllData = async () => {
    await deleteAllUserData();
    setIsDemoMode(false);
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
    setTtsRate(DEFAULT_SETTINGS.defaultTtsRate);
    setForm(createEmptyForm(DEFAULT_SETTINGS));
    setEvaluation(null);
    setParsedResult(null);
    setHasConfirmedCard(false);
  };

  const clarifyingText = parsedResult?.clarifyingQuestion
    ? language === 'te'
      ? parsedResult.clarifyingQuestion.questionTe
      : language === 'hi'
        ? parsedResult.clarifyingQuestion.questionHi
        : parsedResult.clarifyingQuestion.questionEn
    : null;

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: messages.nav.home, icon: <HomeIcon className="h-4 w-4 shrink-0" /> },
    { id: 'voice', label: messages.nav.voice, icon: <Mic className="h-4 w-4 shrink-0" /> },
    {
      id: 'calculator',
      label: messages.nav.calculator,
      icon: <Calculator className="h-4 w-4 shrink-0" />,
    },
    { id: 'mandi', label: messages.nav.mandi, icon: <Store className="h-4 w-4 shrink-0" /> },
    { id: 'msp', label: messages.nav.msp, icon: <BookOpen className="h-4 w-4 shrink-0" /> },
    {
      id: 'history',
      label: messages.nav.history,
      icon: <HistoryIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'settings',
      label: messages.nav.settings,
      icon: <SettingsIcon className="h-4 w-4 shrink-0" />,
    },
  ];

  const renderVoiceAndInputBox = () => (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-6 space-y-4">
      {voiceCaps.sttSupported ? (
        <div className="flex flex-col items-center text-center gap-3">
          <button
            type="button"
            onClick={handleToggleMic}
            className={`w-full sm:w-auto min-w-[220px] inline-flex items-center justify-center gap-3 rounded-2xl px-6 py-4 text-lg font-extrabold text-white shadow-md transition focus:outline-none focus:ring-4 ${
              isListening
                ? 'bg-red-700 hover:bg-red-800 focus:ring-red-300'
                : 'bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-300'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-6 w-6" />
                <span>{messages.stopListening}</span>
              </>
            ) : (
              <>
                <Mic className="h-6 w-6" />
                <span>{messages.startSpeaking}</span>
              </>
            )}
          </button>
          {isListening && (
            <p role="status" className="text-sm font-semibold text-emerald-900">
              {messages.listeningStatus}
            </p>
          )}
        </div>
      ) : (
        <div
          role="status"
          className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-950 flex items-start gap-2"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" />
          <span>{messages.sttUnavailableBanner}</span>
        </div>
      )}

      {sttError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-950"
        >
          {sttError}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runParse(transcriptInput);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          aria-label={messages.liveTranscriptLabel}
          value={transcriptInput}
          onChange={(e) => setTranscriptInput(e.target.value)}
          placeholder={messages.typePlaceholder}
          className="flex-1 min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-base font-bold text-white hover:bg-emerald-900 shrink-0"
        >
          <Send className="h-4 w-4" />
          <span>{messages.analyzeButton}</span>
        </button>
      </form>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-1.5">
          {messages.samplePromptsTitle}:
        </p>
        <div className="flex flex-wrap gap-2">
          {[messages.samplePrompt1, messages.samplePrompt2, messages.samplePrompt3].map(
            (sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTranscriptInput(sample);
                  void runParse(sample);
                }}
                className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-left text-xs sm:text-sm font-medium text-emerald-900 hover:bg-emerald-50"
              >
                {sample}
              </button>
            )
          )}
        </div>
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-bold text-white"
      >
        {messages.skipToMain}
      </a>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-100 border-b border-amber-400 px-4 py-2 text-center text-sm font-semibold text-amber-950 flex items-center justify-center gap-2"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{messages.offlineBanner}</span>
        </div>
      )}

      {/* Persistent SAMPLE Demo Mode Banner */}
      {isDemoMode && (
        <div
          role="status"
          className="bg-purple-100 border-b-2 border-purple-500 px-4 py-2 text-sm font-bold text-purple-950 flex flex-wrap items-center justify-center gap-3"
        >
          <span className="rounded-full bg-purple-700 px-2.5 py-0.5 text-xs font-extrabold text-white">
            Sample Data
          </span>
          <span>{messages.demoBanner}</span>
          <button
            type="button"
            onClick={handleExitDemoMode}
            className="rounded-lg border border-purple-700 bg-white px-3 py-1 text-xs font-bold text-purple-900 hover:bg-purple-50"
          >
            {messages.exitDemoButton}
          </button>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-emerald-200 bg-emerald-800 text-white">
        <div className="mx-auto max-w-4xl px-3 sm:px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <MandiMitraLogo size="sm" className="drop-shadow-sm" />
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">{messages.appTitle}</h1>
              <p className="text-xs sm:text-sm text-emerald-100">{messages.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
                  onClick={() => handleLanguageChange(opt.code)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm font-bold transition ${
                    language === opt.code
                      ? 'border-white bg-white text-emerald-900'
                      : 'border-emerald-500 bg-emerald-900/60 text-emerald-50 hover:bg-emerald-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {authSession ? (
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 border border-emerald-400 px-3 py-1 text-xs font-bold text-white">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-200" />
                  <span>{authSession.user.fullName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-900/80 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{messages.auth.logoutButton}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-emerald-900/80 border border-emerald-500 px-3 py-1 text-xs font-semibold text-emerald-100">
                  {messages.guestBadge}
                </span>
                <button
                  type="button"
                  onClick={() => setAuthScreen('login')}
                  className="inline-flex items-center gap-1 rounded-lg border border-white bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{messages.auth.signInHeaderButton}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 7-Section Responsive Dashboard Navigation */}
        <nav aria-label="Primary navigation" className="bg-emerald-900/90 border-t border-emerald-700">
          <div className="mx-auto max-w-4xl px-2 py-1.5 flex flex-wrap gap-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    if (item.id === 'calculator') {
                      handleOpenCalculatorTab();
                    } else {
                      setActiveTab(item.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold transition ${
                    active
                      ? 'bg-white text-emerald-900 shadow-sm'
                      : 'text-emerald-100 hover:bg-emerald-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main id="main-content" className="mx-auto max-w-4xl px-3 sm:px-4 py-5 space-y-6">
        {activeTab === 'home' && (
          <>
            {/* Hero + Voice Entry */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-extrabold text-slate-900">{messages.homeHeroTitle}</h2>
                <button
                  type="button"
                  onClick={handleStartDemoMode}
                  className="rounded-xl border-2 border-purple-600 bg-purple-50 px-3.5 py-2 text-sm font-bold text-purple-900 hover:bg-purple-100"
                >
                  {messages.tryDemoButton}
                </button>
              </div>
              <p className="text-base text-slate-700">{messages.homeHeroSubtitle}</p>
              {renderVoiceAndInputBox()}
            </section>

            {/* Quick Action Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={handleOpenCalculatorTab}
                className="rounded-2xl border-2 border-slate-200 bg-white p-4 text-left hover:border-emerald-700 transition flex items-center gap-3"
              >
                <Calculator className="h-6 w-6 text-emerald-700 shrink-0" />
                <span className="font-bold text-slate-900">{messages.openCalculatorButton}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mandi')}
                className="rounded-2xl border-2 border-slate-200 bg-white p-4 text-left hover:border-emerald-700 transition flex items-center gap-3"
              >
                <Store className="h-6 w-6 text-emerald-700 shrink-0" />
                <span className="font-bold text-slate-900">{messages.openMandiButton}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('msp')}
                className="rounded-2xl border-2 border-slate-200 bg-white p-4 text-left hover:border-emerald-700 transition flex items-center gap-3"
              >
                <BookOpen className="h-6 w-6 text-emerald-700 shrink-0" />
                <span className="font-bold text-slate-900">{messages.openMspButton}</span>
              </button>
            </section>
          </>
        )}

        {(activeTab === 'voice' || activeTab === 'calculator') && (
          <>
            {activeTab === 'voice' && renderVoiceAndInputBox()}

            {activeTab === 'voice' && parsedResult && (
              <section className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    {messages.liveTranscriptLabel} ({parsedResult.detectedLanguage})
                  </div>
                  <p className="text-base font-medium text-slate-900 mt-1">
                    {parsedResult.sanitizedTranscript}
                  </p>
                  {parsedResult.injectionDetected && (
                    <p className="mt-2 text-xs font-semibold text-amber-900 bg-amber-100 rounded px-2 py-1">
                      {messages.injectionWarning}
                    </p>
                  )}
                </div>

                {clarifyingText && (
                  <div
                    role="status"
                    className="rounded-xl border-2 border-amber-500 bg-amber-50 p-4 flex items-start gap-3"
                  >
                    <HelpCircle className="h-6 w-6 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-amber-950">{messages.clarifyTitle}</div>
                      <p className="text-base font-semibold text-slate-900 mt-0.5">
                        {clarifyingText}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {(hasConfirmedCard || activeTab === 'calculator') && (
              <div ref={confirmSectionRef}>
                <ConfirmationCard
                  form={form}
                  messages={messages}
                  isDirtySinceCalc={isDirtySinceCalc}
                  validationError={validationError}
                  onChange={handleFormChange}
                  onConfirm={() => void handleConfirmAndCalculate()}
                />
              </div>
            )}

            {evaluation && (
              <ResultsCard
                evaluation={evaluation}
                language={language}
                messages={messages}
                voiceCaps={voiceCaps}
                isSpeakingTts={isSpeakingTts}
                ttsRate={ttsRate}
                onPlayVoice={handlePlayVoice}
                onStopVoice={handleStopVoice}
                onChangeTtsRate={setTtsRate}
                onRecalculate={() =>
                  confirmSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                }
                onCompareMandis={() => setActiveTab('mandi')}
              />
            )}
          </>
        )}

        {activeTab === 'mandi' && (
          <MandiPricesView
            messages={messages}
            initialCrop={form.crop || 'Paddy'}
            initialState={form.state || settings.defaultState || 'Andhra Pradesh'}
            initialDistrict={form.district || settings.defaultDistrict}
            isOnline={isOnline}
            isDemoMode={isDemoMode}
          />
        )}

        {activeTab === 'msp' && <MspInfoView messages={messages} />}

        {activeTab === 'history' && (
          <HistoryView
            items={history}
            messages={messages}
            onReopen={handleReopenHistory}
            onClear={handleClearHistory}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            messages={messages}
            authUser={authSession?.user ?? null}
            onUpdateSettings={updateSettings}
            onDeleteAllData={handleDeleteAllData}
            onOpenAuth={() => setAuthScreen('login')}
            onLogout={() => void handleLogout()}
          />
        )}
      </main>
    </div>
  );
};

export default App;
