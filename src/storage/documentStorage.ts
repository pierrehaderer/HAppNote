import {NativeModules, PermissionsAndroid, Platform} from 'react-native';
import {Labels, type TranslationKey} from '../i18n';
import {ErrorCode} from './errorCodes';
import {DEFAULT_FILE_NAME, isDefaultFileName, isFileNameTaken, sortFileNamesForOpenList, validateFileName} from './fileName';
import {
  getStoredCurrentFileName,
  persistCurrentFileName,
} from './sessionStorage';
import {logErrorForDebug} from '../utils/logErrorForDebug';
import {buildRelativeFilePath} from './storagePathSettings';

export type DocumentEntry = {
  fileName: string;
  modifiedAtMs: number;
};

type NativeDocumentEntry = {
  fileName: string;
  modifiedAtMs: number;
};

type DocumentStorageModule = {
  saveDocument(content: string, fileName: string): Promise<string>;
  loadDocument(fileName: string): Promise<string>;
  listDocuments(): Promise<NativeDocumentEntry[]>;
  deleteDocument(fileName: string): Promise<void>;
  getStorageBasePath(): Promise<string>;
  setStorageBasePath(basePath: string): Promise<string>;
};

type TranslateFn = (key: TranslationKey) => string;

const {DocumentStorage} = NativeModules as {
  DocumentStorage: DocumentStorageModule;
};

function relativePath(fileName: string): string {
  return buildRelativeFilePath(fileName);
}

async function ensureLegacyStoragePermission(t: TranslateFn): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version >= 29) {
    return;
  }

  const writeGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
  );
  const readGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
  );
  if (writeGranted && readGranted) {
    return;
  }

  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
  ]);

  const writeResult = result[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE];
  const readResult = result[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE];

  if (
    writeResult !== PermissionsAndroid.RESULTS.GRANTED ||
    readResult !== PermissionsAndroid.RESULTS.GRANTED
  ) {
    throw new Error(Labels.error.storagePermissionDenied);
  }
}

function ensureNativeDocumentStorage(): DocumentStorageModule {
  if (
    !DocumentStorage?.loadDocument ||
    !DocumentStorage?.saveDocument ||
    !DocumentStorage?.listDocuments ||
    !DocumentStorage?.deleteDocument
  ) {
    throw new Error(ErrorCode.nativeModuleMissing);
  }
  return DocumentStorage;
}

function mapDocumentEntries(raw: NativeDocumentEntry[]): DocumentEntry[] {
  return raw.map(entry => ({
    fileName: entry.fileName,
    modifiedAtMs: entry.modifiedAtMs ?? 0,
  }));
}

function sortDocumentEntriesByFileNames(
  entries: DocumentEntry[],
  sortedFileNames: string[],
): DocumentEntry[] {
  const byName = new Map(
    entries.map(entry => [entry.fileName.toLowerCase(), entry]),
  );

  return sortedFileNames.map(fileName => {
    const existing = byName.get(fileName.toLowerCase());
    return existing ?? {fileName, modifiedAtMs: 0};
  });
}

async function fetchDocumentEntries(t: TranslateFn): Promise<DocumentEntry[]> {
  if (Platform.OS === 'android') {
    await ensureLegacyStoragePermission(t);
  }

  const raw = await ensureNativeDocumentStorage().listDocuments();
  return mapDocumentEntries(raw);
}

export async function listDocuments(t: TranslateFn): Promise<string[]> {
  const entries = await fetchDocumentEntries(t);
  return sortFileNamesForOpenList(entries.map(entry => entry.fileName));
}

export async function listDocumentsWithMetadata(
  t: TranslateFn,
): Promise<DocumentEntry[]> {
  const entries = await fetchDocumentEntries(t);
  const sortedFileNames = sortFileNamesForOpenList(
    entries.map(entry => entry.fileName),
  );
  return sortDocumentEntriesByFileNames(entries, sortedFileNames);
}

export async function listExistingDocuments(t: TranslateFn): Promise<string[]> {
  const entries = await fetchDocumentEntries(t);
  return sortFileNamesForOpenList(entries.map(entry => entry.fileName));
}

export async function listExistingDocumentsWithMetadata(
  t: TranslateFn,
): Promise<DocumentEntry[]> {
  const entries = await fetchDocumentEntries(t);
  const sortedFileNames = sortFileNamesForOpenList(
    entries.map(entry => entry.fileName),
  );
  return sortDocumentEntriesByFileNames(entries, sortedFileNames);
}

export async function openDocument(
  fileNameInput: string,
  t: TranslateFn,
): Promise<{fileName: string; content: string}> {
  const fileName = validateFileName(fileNameInput);

  try {
    const content = await loadDocument(fileName, t);
    await persistCurrentFileName(fileName);
    return {fileName, content};
  } catch (error) {
    if (isDefaultFileName(fileName)) {
      logErrorForDebug('openDocument default file missing', error);
      await persistCurrentFileName(fileName);
      return {fileName, content: ''};
    }
    throw error;
  }
}

export async function loadDocument(
  fileNameInput: string,
  t: TranslateFn,
): Promise<string> {
  const fileName = validateFileName(fileNameInput);

  if (Platform.OS === 'android') {
    await ensureLegacyStoragePermission(t);
  }

  return ensureNativeDocumentStorage().loadDocument(fileName);
}

async function writeDocument(
  content: string,
  fileName: string,
  t: TranslateFn,
): Promise<string> {
  if (Platform.OS === 'android') {
    await ensureLegacyStoragePermission(t);
  }

  return ensureNativeDocumentStorage().saveDocument(content, fileName);
}

export async function saveDocument(
  content: string,
  fileNameInput: string,
  t: TranslateFn,
): Promise<string> {
  const fileName = validateFileName(fileNameInput);
  const path = await writeDocument(content, fileName, t);
  await persistCurrentFileName(fileName);
  return relativePath(fileName);
}

export async function deleteDocument(
  fileNameInput: string,
  t: TranslateFn,
): Promise<void> {
  const fileName = validateFileName(fileNameInput);

  if (Platform.OS === 'android') {
    await ensureLegacyStoragePermission(t);
  }

  await ensureNativeDocumentStorage().deleteDocument(fileName);

  if (isDefaultFileName(fileName)) {
    try {
      await writeDocument('', DEFAULT_FILE_NAME, t);
    } catch (error) {
      logErrorForDebug('deleteDocument recreate default', error);
      throw error;
    }
  }
}

export async function renameDocument(
  oldFileNameInput: string,
  newFileNameInput: string,
  content: string,
  t: TranslateFn,
): Promise<string> {
  const oldFileName = validateFileName(oldFileNameInput);
  const newFileName = validateFileName(newFileNameInput);

  if (oldFileName.toLowerCase() === newFileName.toLowerCase()) {
    return oldFileName;
  }

  const existingFiles = await listDocuments(t);
  if (isFileNameTaken(newFileName, existingFiles)) {
    throw new Error(Labels.error.fileAlreadyExists);
  }

  try {
    await writeDocument(content, newFileName, t);
  } catch (error) {
    logErrorForDebug('renameDocument save', error);
    throw error;
  }

  try {
    await deleteDocument(oldFileName, t);
  } catch (error) {
    logErrorForDebug('renameDocument delete', error);
    throw error;
  }

  await persistCurrentFileName(newFileName);
  return newFileName;
}

export async function loadLastEditingSession(t: TranslateFn): Promise<{
  fileName: string;
  content: string;
}> {
  const stored = await getStoredCurrentFileName();
  let fileName = DEFAULT_FILE_NAME;

  if (stored) {
    try {
      fileName = validateFileName(stored);
    } catch {
      fileName = DEFAULT_FILE_NAME;
    }
  }

  try {
    const content = await loadDocument(fileName, t);
    return {fileName, content};
  } catch (error) {
    logErrorForDebug('loadLastEditingSession', error);
    return {fileName: DEFAULT_FILE_NAME, content: ''};
  }
}

export async function saveDefaultDocument(
  content: string,
  t: TranslateFn,
): Promise<string> {
  return saveDocument(content, DEFAULT_FILE_NAME, t);
}

export {DEFAULT_FILE_NAME, relativePath};
