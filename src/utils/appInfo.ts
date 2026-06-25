import {NativeModules} from 'react-native';
import {APP_AUTHOR, APP_VERSION} from '../constants/app';

type NativeAppInfoModule = {
  getAppInfo?: () => Promise<{version: string; buildDate: string}>;
};

const {DocumentStorage} = NativeModules as {
  DocumentStorage: NativeAppInfoModule;
};

export type AppInformation = {
  author: string;
  version: string;
  buildDate: string;
};

export async function loadAppInformation(): Promise<AppInformation> {
  const fallback: AppInformation = {
    author: APP_AUTHOR,
    version: APP_VERSION,
    buildDate: '',
  };

  if (!DocumentStorage?.getAppInfo) {
    return fallback;
  }

  try {
    const native = await DocumentStorage.getAppInfo();
    return {
      author: APP_AUTHOR,
      version: native.version || APP_VERSION,
      buildDate: native.buildDate ?? '',
    };
  } catch {
    return fallback;
  }
}

const INTL_LOCALE: Record<string, string> = {
  fr: 'fr-FR',
  en: 'en-US',
  de: 'de-DE',
  als: 'de-DE',
};

export function formatBuildDate(
  buildDate: string,
  locale: string,
): string {
  if (!buildDate) {
    return '—';
  }

  const parts = buildDate.split('-').map(part => Number.parseInt(part, 10));
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return buildDate;
  }

  const [year, month, day] = parts;
  const intlLocale = INTL_LOCALE[locale] ?? locale;
  return new Intl.DateTimeFormat(intlLocale, {dateStyle: 'long'}).format(
    new Date(year, month - 1, day),
  );
}
