import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createEditHistory,
  type EditHistoryState,
  isEditHistoryValidForContent,
} from './editHistory';

const EDIT_HISTORY_PREFIX = '@happnote/editHistory/';

export function editHistoryStorageKey(fileName: string): string {
  return `${EDIT_HISTORY_PREFIX}${encodeURIComponent(fileName)}`;
}

function parseEditHistoryState(raw: string): EditHistoryState | null {
  try {
    const parsed = JSON.parse(raw) as EditHistoryState;
    if (
      !Array.isArray(parsed.entries) ||
      parsed.entries.length === 0 ||
      typeof parsed.index !== 'number' ||
      parsed.index < 0 ||
      parsed.index >= parsed.entries.length ||
      parsed.entries.some(entry => typeof entry !== 'string')
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function loadEditHistory(
  fileName: string,
): Promise<EditHistoryState | null> {
  const raw = await AsyncStorage.getItem(editHistoryStorageKey(fileName));
  if (!raw) {
    return null;
  }
  return parseEditHistoryState(raw);
}

export async function saveEditHistory(
  fileName: string,
  state: EditHistoryState,
): Promise<void> {
  await AsyncStorage.setItem(
    editHistoryStorageKey(fileName),
    JSON.stringify(state),
  );
}

export async function clearEditHistory(fileName: string): Promise<void> {
  await AsyncStorage.removeItem(editHistoryStorageKey(fileName));
}

export async function migrateEditHistory(
  fromFileName: string,
  toFileName: string,
): Promise<void> {
  const state = await loadEditHistory(fromFileName);
  if (!state) {
    return;
  }
  await saveEditHistory(toFileName, state);
  await clearEditHistory(fromFileName);
}

export async function resolveEditHistoryForDocument(
  fileName: string,
  content: string,
): Promise<EditHistoryState> {
  const stored = await loadEditHistory(fileName);
  if (stored && isEditHistoryValidForContent(stored, content)) {
    return stored;
  }

  const fresh = createEditHistory(content);
  await saveEditHistory(fileName, fresh);
  return fresh;
}
