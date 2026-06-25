export type FontSizeOption = 'small' | 'medium' | 'large';

export const FONT_SIZE_STORAGE_KEY = '@happnotes/fontSizeOption';

export const SELECTABLE_FONT_SIZES: FontSizeOption[] = [
  'small',
  'medium',
  'large',
];

const FONT_SIZE_STEP = 0.15;

const FONT_SIZE_MULTIPLIERS: Record<FontSizeOption, number> = {
  small: 1,
  medium: 1.15 + FONT_SIZE_STEP,
  large: 1.3 + FONT_SIZE_STEP * 2,
};

export function isSupportedFontSize(value: string | null): value is FontSizeOption {
  return value === 'small' || value === 'medium' || value === 'large';
}

export const HEADER_FILE_NAME_BASE_MAX_LENGTH = 20;
export const OPEN_FILE_LIST_BASE_MAX_LENGTH = 25;

export function getHeaderFileNameMaxLength(option: FontSizeOption): number {
  return Math.max(
    8,
    Math.round(HEADER_FILE_NAME_BASE_MAX_LENGTH / FONT_SIZE_MULTIPLIERS[option]),
  );
}

export function getOpenFileListMaxLength(option: FontSizeOption): number {
  return Math.max(
    10,
    Math.round(OPEN_FILE_LIST_BASE_MAX_LENGTH / FONT_SIZE_MULTIPLIERS[option]),
  );
}

export function scaleFontSize(
  baseSize: number,
  option: FontSizeOption,
): number {
  return Math.round(baseSize * FONT_SIZE_MULTIPLIERS[option]);
}

export function scaleLineHeight(
  baseFontSize: number,
  baseLineHeight: number,
  option: FontSizeOption,
): number {
  const ratio = baseLineHeight / baseFontSize;
  return Math.round(scaleFontSize(baseFontSize, option) * ratio);
}
