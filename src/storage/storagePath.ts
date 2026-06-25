export const APP_FOLDER = 'HAppNotes';
export const DEFAULT_STORAGE_BASE = 'Documents';

const INVALID_PATH_CHARS = /[\\:*?"<>|]/;
const INVALID_SEGMENT = /^\.+$/;

export class InvalidStoragePathError extends Error {
  constructor(message = 'error.invalidStoragePath') {
    super(message);
    this.name = 'InvalidStoragePathError';
  }
}

export function normalizeStorageBasePath(input: string): string {
  const trimmed = input.trim().replace(/\\/g, '/');
  const segments = trimmed
    .split('/')
    .map(segment => segment.trim())
    .filter(segment => segment.length > 0);

  if (segments.length === 0) {
    throw new InvalidStoragePathError();
  }

  for (const segment of segments) {
    if (segment === '..' || INVALID_SEGMENT.test(segment)) {
      throw new InvalidStoragePathError();
    }
    if (INVALID_PATH_CHARS.test(segment)) {
      throw new InvalidStoragePathError();
    }
    if (segment.toLowerCase() === APP_FOLDER.toLowerCase()) {
      throw new InvalidStoragePathError();
    }
  }

  return segments.join('/');
}

export function formatStoragePath(basePath: string): string {
  return `${normalizeStorageBasePath(basePath)}/${APP_FOLDER}`;
}

export function isValidStorageBasePath(input: string): boolean {
  try {
    normalizeStorageBasePath(input);
    return true;
  } catch {
    return false;
  }
}
