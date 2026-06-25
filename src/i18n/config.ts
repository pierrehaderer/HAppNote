import type {Locale, TranslationKey, Translations} from './types';
import {LOCALES} from './types';
import als from './locales/als';
import de from './locales/de';
import en from './locales/en';
import fr from './locales/fr';

export const DEFAULT_LOCALE: Locale = 'fr';

export const LOCALE_STORAGE_KEY = '@happnote/locale';

/** Langues proposées dans le menu déroulant. */
export const SELECTABLE_LOCALES: Locale[] = ['fr', 'de', 'en', 'als'];

/** Libellés affichés toujours dans la langue concernée (non traduits). */
export const LOCALE_NATIVE_LABELS: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
  als: 'Elsässisch',
};

const translations: Record<Locale, Translations> = {fr, en, de, als};

export function translate(locale: Locale, key: TranslationKey): string {
  return translations[locale][key];
}

export function getLocaleNativeLabel(locale: Locale): string {
  return LOCALE_NATIVE_LABELS[locale];
}

export function isSupportedLocale(value: string | null): value is Locale {
  return value !== null && LOCALES.includes(value as Locale);
}

export {translations};
