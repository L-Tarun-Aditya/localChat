// Localization index — central access point for all UI strings.
// The language is user-controlled and accessible from every screen
// via LocalizationContext.

import { en } from './en';
import { kn } from './kn';

export type SupportedLanguage = 'en' | 'kn';

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English (EN)',
  kn: 'ಕನ್ನಡ (KN)',
};

export const LANGUAGE_CODES: Record<SupportedLanguage, string> = {
  en: 'EN',
  kn: 'KN',
};

export const translations = { en, kn } as const;

export type Strings = typeof en;

/**
 * Get the translations for a given language.
 * Falls back to English if the language is not supported.
 */
export function getStrings(language: SupportedLanguage): Strings {
  return translations[language] ?? translations.en;
}

export { en, kn };
