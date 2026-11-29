// LocalizationContext — provides language state and strings to every screen.
// Language is user-switchable from any screen. Persisted via AsyncStorage.

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getStrings, type SupportedLanguage, type Strings } from '../localization';

const LANGUAGE_STORAGE_KEY = '@sahaya_language';
const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

interface LocalizationContextValue {
  language: SupportedLanguage;
  strings: Strings;
  setLanguage: (lang: SupportedLanguage) => void;
}

const LocalizationContext = createContext<LocalizationContextValue>({
  language: DEFAULT_LANGUAGE,
  strings: getStrings(DEFAULT_LANGUAGE),
  setLanguage: () => {},
});

export function LocalizationProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(DEFAULT_LANGUAGE);

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((stored) => {
        if (stored === 'en' || stored === 'kn') {
          setLanguageState(stored);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang).catch(() => {});
  }, []);

  return (
    <LocalizationContext.Provider value={{ language, strings: getStrings(language), setLanguage }}>
      {children}
    </LocalizationContext.Provider>
  );
}

export function useLocalization(): LocalizationContextValue {
  return useContext(LocalizationContext);
}
