import {Labels} from '../i18n';
import type {FontSizeOption} from '../theme/fontScale';
import {
  getHeaderFileNameMaxLength,
  getOpenFileListMaxLength,
} from '../theme/fontScale';

const INVALID_CHARS = /[\\/:*?"<>|]/;
export const FILE_EXTENSION = '.txt';

export function stripFileExtensionForDisplay(fileName: string): string {
  if (fileName.toLowerCase().endsWith(FILE_EXTENSION)) {
    return fileName.slice(0, -FILE_EXTENSION.length);
  }
  return fileName;
}

export function normalizeFileName(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('..')) {
    return null;
  }
  if (INVALID_CHARS.test(trimmed)) {
    return null;
  }
  if (trimmed.toLowerCase().endsWith(FILE_EXTENSION)) {
    return trimmed;
  }
  return `${trimmed}${FILE_EXTENSION}`;
}

export function validateFileName(input: string): string {
  const normalized = normalizeFileName(input);
  if (!normalized) {
    throw new Error(Labels.error.invalidFileName);
  }
  return normalized;
}

export const DEFAULT_FILE_NAME = `_default${FILE_EXTENSION}`;
export const HEADER_FILE_NAME_MAX_LENGTH = 20;
export const OPEN_FILE_LIST_MAX_LENGTH = 25;

export function isDefaultFileName(fileName: string): boolean {
  return fileName.toLowerCase() === DEFAULT_FILE_NAME.toLowerCase();
}

export function formatFileNameForOpenList(
  fileName: string,
  defaultFileLabel: string,
  fontSizeOption: FontSizeOption = 'small',
): string {
  if (isDefaultFileName(fileName)) {
    return defaultFileLabel;
  }

  const maxLength = getOpenFileListMaxLength(fontSizeOption);
  const displayName = stripFileExtensionForDisplay(fileName);
  if (displayName.length <= maxLength) {
    return displayName;
  }
  return `${displayName.slice(0, maxLength)}...`;
}

export function sortExistingFileNames(fileNames: string[]): string[] {
  const others = fileNames
    .filter(name => !isDefaultFileName(name))
    .sort((a, b) =>
      stripFileExtensionForDisplay(a).localeCompare(
        stripFileExtensionForDisplay(b),
        undefined,
        {sensitivity: 'base'},
      ),
    );

  if (fileNames.some(isDefaultFileName)) {
    return [DEFAULT_FILE_NAME, ...others];
  }

  return others;
}

export function sortFileNamesForOpenList(fileNames: string[]): string[] {
  const others = fileNames
    .filter(name => !isDefaultFileName(name))
    .sort((a, b) =>
      stripFileExtensionForDisplay(a).localeCompare(
        stripFileExtensionForDisplay(b),
        undefined,
        {sensitivity: 'base'},
      ),
    );

  return [DEFAULT_FILE_NAME, ...others];
}

export function formatFileNameForHeader(
  fileName: string,
  fontSizeOption: FontSizeOption = 'small',
): string {
  const maxLength = getHeaderFileNameMaxLength(fontSizeOption);
  const displayName = stripFileExtensionForDisplay(fileName);
  if (displayName.length <= maxLength) {
    return displayName;
  }
  return `${displayName.slice(0, maxLength)}...`;
}

export function isFileNameTaken(
  fileName: string,
  existingFileNames: readonly string[],
): boolean {
  const normalized = fileName.toLowerCase();
  return existingFileNames.some(
    name => name.toLowerCase() === normalized,
  );
}

export function isRenameTargetTaken(
  input: string,
  currentFileName: string,
  existingFileNames: readonly string[],
): boolean {
  const normalized = normalizeFileName(input);
  if (!normalized) {
    return false;
  }
  if (normalized.toLowerCase() === currentFileName.toLowerCase()) {
    return false;
  }
  return isFileNameTaken(normalized, existingFileNames);
}

export function getSaveAsDisplayName(fileName: string): string {
  if (isDefaultFileName(fileName)) {
    return '';
  }
  return stripFileExtensionForDisplay(fileName);
}
