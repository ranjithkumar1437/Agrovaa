import { SupportedLanguage } from '@mandimitra/shared';

export interface VoiceCapabilities {
  sttSupported: boolean;
  sttProvider: 'web-speech' | 'cloud' | 'none';
  ttsSupported: boolean;
  ttsVoiceAvailableForLang: boolean;
  ttsProvider: 'web-speech' | 'cloud' | 'none';
  sttFallbackReason: string | null;
  ttsFallbackReason: string | null;
}

export interface SttCallbacks {
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onError: (code: string, message: string) => void;
  onEnd: () => void;
}

export interface SttAdapter {
  readonly providerName: 'web-speech' | 'cloud';
  isSupported(): boolean;
  start(lang: SupportedLanguage, callbacks: SttCallbacks): void;
  stop(): void;
}

export interface TtsCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface TtsAdapter {
  readonly providerName: 'web-speech' | 'cloud';
  isSupported(): boolean;
  hasVoiceForLanguage(lang: SupportedLanguage): boolean;
  speak(text: string, lang: SupportedLanguage, rate: number, callbacks?: TtsCallbacks): void;
  stop(): void;
}

export interface CloudVoiceStatus {
  sttAvailable: boolean;
  ttsAvailable: boolean;
  provider: string;
}
