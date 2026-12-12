import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources } from './resources';

export type Language = 'sv' | 'en';
export const languageStorageKey = 'wedlumi-language';

export function getSavedLanguage(): Language {
  try {
    return localStorage.getItem(languageStorageKey) === 'en' ? 'en' : 'sv';
  } catch {
    return 'sv';
  }
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(languageStorageKey, language);
  } catch {
    // Language selection still works for the current page if storage is unavailable.
  }
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = getSavedLanguage();
}

void i18n.use(initReactI18next).init({
  resources,
  lng: getSavedLanguage(),
  fallbackLng: 'sv',
  supportedLngs: ['sv', 'en'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
