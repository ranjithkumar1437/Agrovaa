import { SupportedLanguage } from '@mandimitra/shared';

export interface CloudVoiceCapabilities {
  sttAvailable: boolean;
  ttsAvailable: boolean;
  provider: string;
}

export interface CloudVoiceProvider {
  getCapabilities(): CloudVoiceCapabilities;
  transcribeAudio?(audioBase64: string, language: SupportedLanguage): Promise<string>;
  synthesizeSpeech?(text: string, language: SupportedLanguage, rate: number): Promise<Buffer>;
}

/**
 * Default pluggable cloud voice adapter when no external cloud STT/TTS API keys are configured.
 * Reports availability honestly without logging audio.
 */
export const UnconfiguredCloudVoiceProvider: CloudVoiceProvider = {
  getCapabilities() {
    return {
      sttAvailable: false,
      ttsAvailable: false,
      provider: 'none',
    };
  },
};
