import {TECHNICAL_ERROR_CODES} from '../storage/errorCodes';
import {logErrorForDebug} from '../utils/logErrorForDebug';
import {translations} from './config';
import type {TranslationKey} from './types';
import {Labels} from './labels';

const translationKeys = new Set(Object.keys(translations.fr));

export function isTranslationKey(key: string): key is TranslationKey {
  return translationKeys.has(key);
}

function resolveTranslationKey(
  key: string,
  t: (key: TranslationKey) => string,
): string {
  if (TECHNICAL_ERROR_CODES.has(key)) {
    return t(Labels.error.technical);
  }

  if (isTranslationKey(key)) {
    return t(key);
  }

  return t(Labels.error.saveFailed);
}

export function resolveErrorMessage(
  error: unknown,
  t: (key: TranslationKey) => string,
): string {
  logErrorForDebug('resolveErrorMessage', error);

  const code = (error as {code?: string})?.code;
  if (code) {
    return resolveTranslationKey(code, t);
  }

  if (error instanceof Error) {
    return resolveTranslationKey(error.message, t);
  }

  return t(Labels.error.saveFailed);
}
