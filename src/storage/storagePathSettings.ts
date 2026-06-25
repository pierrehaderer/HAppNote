import {NativeModules} from 'react-native';
import {
  DEFAULT_STORAGE_BASE,
  formatStoragePath,
  InvalidStoragePathError,
  normalizeStorageBasePath,
} from './storagePath';
import {ErrorCode} from './errorCodes';

type StoragePathModule = {
  getStorageBasePath(): Promise<string>;
  setStorageBasePath(basePath: string): Promise<string>;
};

const {DocumentStorage} = NativeModules as {
  DocumentStorage: StoragePathModule;
};

let cachedStorageBasePath: string = DEFAULT_STORAGE_BASE;

function ensureStoragePathModule(): StoragePathModule {
  if (
    !DocumentStorage?.getStorageBasePath ||
    !DocumentStorage?.setStorageBasePath
  ) {
    throw new Error(ErrorCode.nativeModuleMissing);
  }
  return DocumentStorage;
}

export function getCachedStorageBasePath(): string {
  return cachedStorageBasePath;
}

export async function loadStorageBasePath(): Promise<string> {
  const basePath = await ensureStoragePathModule().getStorageBasePath();
  cachedStorageBasePath = normalizeStorageBasePath(basePath);
  return cachedStorageBasePath;
}

export async function changeStorageBasePath(
  basePathInput: string,
): Promise<string> {
  const normalized = normalizeStorageBasePath(basePathInput);
  const fullPath =
    await ensureStoragePathModule().setStorageBasePath(normalized);
  cachedStorageBasePath = normalized;
  return fullPath;
}

export function buildRelativeFilePath(fileName: string): string {
  return `${formatStoragePath(cachedStorageBasePath)}/${fileName}`;
}

export {DEFAULT_STORAGE_BASE, formatStoragePath, InvalidStoragePathError};
