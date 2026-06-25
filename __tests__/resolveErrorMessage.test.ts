import {Labels} from '../src/i18n/labels';
import {resolveErrorMessage} from '../src/i18n/resolveErrorMessage';
import {ErrorCode} from '../src/storage/errorCodes';
import type {TranslationKey} from '../src/i18n/types';

const t = (key: TranslationKey) => key;

describe('resolveErrorMessage', () => {
  it('affiche un message générique pour les erreurs techniques', () => {
    expect(
      resolveErrorMessage(new Error(ErrorCode.nativeModuleMissing), t),
    ).toBe(Labels.error.technical);
  });

  it('conserve les messages utilisateur pour les autres erreurs', () => {
    expect(
      resolveErrorMessage(new Error(Labels.error.invalidFileName), t),
    ).toBe(Labels.error.invalidFileName);
  });
});
