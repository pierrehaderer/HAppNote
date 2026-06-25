import type {Locale} from '../i18n/types';

const INTL_LOCALE_BY_APP_LOCALE: Record<Locale, string> = {
  fr: 'fr-FR',
  en: 'en-GB',
  de: 'de-DE',
  als: 'de-DE',
};

export function formatDocumentModifiedAt(
  modifiedAtMs: number,
  locale: Locale,
): string {
  if (!modifiedAtMs) {
    return '';
  }

  const intlLocale = INTL_LOCALE_BY_APP_LOCALE[locale];
  return new Intl.DateTimeFormat(intlLocale, {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(modifiedAtMs));
}
