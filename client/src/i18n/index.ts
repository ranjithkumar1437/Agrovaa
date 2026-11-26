import { SupportedLanguage } from '@mandimitra/shared';
import en from './en.json';
import te from './te.json';
import hi from './hi.json';

export type I18nMessages = typeof en;

const DICTIONARIES: Record<SupportedLanguage, I18nMessages> = {
  en,
  te,
  hi,
};

export function getMessages(lang: SupportedLanguage): I18nMessages {
  return DICTIONARIES[lang] ?? en;
}

export const LANGUAGE_LOCALE_MAP: Record<SupportedLanguage, string> = {
  te: 'te-IN',
  hi: 'hi-IN',
  en: 'en-IN',
};
