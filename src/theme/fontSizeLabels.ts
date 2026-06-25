import {Labels, type TranslationKey} from '../i18n';
import type {FontSizeOption} from './fontScale';

const FONT_SIZE_LABELS: Record<FontSizeOption, TranslationKey> = {
  small: Labels.config.fontSizeSmall,
  medium: Labels.config.fontSizeMedium,
  large: Labels.config.fontSizeLarge,
};

export function getFontSizeLabel(
  option: FontSizeOption,
  t: (key: TranslationKey) => string,
): string {
  return t(FONT_SIZE_LABELS[option]);
}
