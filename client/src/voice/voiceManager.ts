import { SupportedLanguage } from '@mandimitra/shared';
import { CloudVoiceStatus, SttAdapter, TtsAdapter, VoiceCapabilities } from './voiceTypes.js';
import { WebSpeechSttAdapter, WebSpeechTtsAdapter } from './webSpeechAdapters.js';

export function detectVoiceCapabilities(
  lang: SupportedLanguage,
  sttAdapter: SttAdapter = new WebSpeechSttAdapter(),
  ttsAdapter: TtsAdapter = new WebSpeechTtsAdapter(),
  cloudStatus?: CloudVoiceStatus
): VoiceCapabilities {
  const browserStt = sttAdapter.isSupported();
  const browserTts = ttsAdapter.isSupported();
  const hasLangVoice = browserTts && ttsAdapter.hasVoiceForLanguage(lang);

  let sttProvider: VoiceCapabilities['sttProvider'] = 'none';
  let sttFallbackReason: string | null = null;
  if (browserStt) {
    sttProvider = 'web-speech';
  } else if (cloudStatus?.sttAvailable) {
    sttProvider = 'cloud';
  } else {
    sttFallbackReason = 'Speech recognition is not supported in this browser; switched to text input.';
  }

  let ttsProvider: VoiceCapabilities['ttsProvider'] = 'none';
  let ttsFallbackReason: string | null = null;
  if (browserTts && hasLangVoice) {
    ttsProvider = 'web-speech';
  } else if (cloudStatus?.ttsAvailable) {
    ttsProvider = 'cloud';
  } else if (!browserTts) {
    ttsFallbackReason = 'Speech synthesis is unavailable in this browser; showing text summary.';
  } else {
    ttsFallbackReason = `No ${lang.toUpperCase()} TTS voice installed on this device; showing text summary.`;
  }

  return {
    sttSupported: sttProvider !== 'none',
    sttProvider,
    ttsSupported: ttsProvider !== 'none',
    ttsVoiceAvailableForLang: hasLangVoice || Boolean(cloudStatus?.ttsAvailable),
    ttsProvider,
    sttFallbackReason,
    ttsFallbackReason,
  };
}
