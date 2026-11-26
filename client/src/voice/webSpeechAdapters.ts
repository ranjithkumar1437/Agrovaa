import { SupportedLanguage } from '@mandimitra/shared';
import { LANGUAGE_LOCALE_MAP } from '../i18n/index.js';
import { SttAdapter, SttCallbacks, TtsAdapter, TtsCallbacks } from './voiceTypes.js';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export class WebSpeechSttAdapter implements SttAdapter {
  public readonly providerName = 'web-speech' as const;
  private recognition: SpeechRecognitionLike | null = null;

  isSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  }

  start(lang: SupportedLanguage, callbacks: SttCallbacks): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError('NOT_SUPPORTED', 'Web Speech API is not supported in this browser.');
      callbacks.onEnd();
      return;
    }

    this.stop();

    const recognition = new Ctor();
    recognition.lang = LANGUAGE_LOCALE_MAP[lang];
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (!res) continue;
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalText += piece;
        } else {
          interim += piece;
        }
      }
      if (interim.trim()) {
        callbacks.onInterim(interim.trim());
      }
      if (finalText.trim()) {
        callbacks.onFinal(finalText.trim());
      }
    };

    recognition.onerror = (event) => {
      const code = event.error || 'UNKNOWN';
      const friendly =
        code === 'not-allowed' || code === 'service-not-allowed'
          ? 'Microphone permission denied. You can type your offer below.'
          : code === 'network'
            ? 'Voice recognition requires network in this browser. Switch to typed input below.'
            : code === 'no-speech'
              ? 'No speech detected. Try speaking again or type below.'
              : `Voice input error (${code}). Please type your offer below.`;
      callbacks.onError(code, friendly);
    };

    recognition.onend = () => {
      this.recognition = null;
      callbacks.onEnd();
    };

    this.recognition = recognition;
    try {
      recognition.start();
    } catch {
      this.recognition = null;
      callbacks.onError('START_FAILED', 'Could not start microphone. Please type your offer.');
      callbacks.onEnd();
    }
  }

  stop(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      this.recognition = null;
    }
  }
}

export class WebSpeechTtsAdapter implements TtsAdapter {
  public readonly providerName = 'web-speech' as const;

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  hasVoiceForLanguage(lang: SupportedLanguage): boolean {
    if (!this.isSupported()) return false;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) {
      // Voices may load asynchronously in Chrome; only claim exact voice if list is populated and matches
      return false;
    }
    return voices.some((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
  }

  speak(text: string, lang: SupportedLanguage, rate: number, callbacks?: TtsCallbacks): void {
    if (!this.isSupported()) {
      callbacks?.onError?.('Speech synthesis is unavailable in this browser.');
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = LANGUAGE_LOCALE_MAP[lang];
    utterance.lang = targetLocale;
    utterance.rate = Math.min(2, Math.max(0.5, rate));

    const voices = window.speechSynthesis.getVoices();
    const exactVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));

    if (exactVoice) {
      utterance.voice = exactVoice;
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.('Could not play audio summary.');

    window.speechSynthesis.speak(utterance);
  }

  stop(): void {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  }
}
