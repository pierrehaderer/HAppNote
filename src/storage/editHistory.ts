export type EditHistoryState = {
  entries: string[];
  index: number;
};

export function createEditHistory(content: string): EditHistoryState {
  return {entries: [content], index: 0};
}

export function isEditHistoryValidForContent(
  state: EditHistoryState,
  content: string,
): boolean {
  const {entries, index} = state;
  if (!Array.isArray(entries) || entries.length === 0) {
    return false;
  }
  if (index < 0 || index >= entries.length) {
    return false;
  }
  return entries[index] === content;
}

export function commitEditHistoryEntry(
  state: EditHistoryState,
  newText: string,
): EditHistoryState {
  if (state.entries[state.index] === newText) {
    return state;
  }

  const entries = state.entries.slice(0, state.index + 1);
  entries.push(newText);
  return {entries, index: entries.length - 1};
}

export function undoEditHistory(
  state: EditHistoryState,
): {state: EditHistoryState; text: string} | null {
  if (state.index <= 0) {
    return null;
  }

  const index = state.index - 1;
  return {state: {entries: state.entries, index}, text: state.entries[index]};
}

export function redoEditHistory(
  state: EditHistoryState,
): {state: EditHistoryState; text: string} | null {
  if (state.index >= state.entries.length - 1) {
    return null;
  }

  const index = state.index + 1;
  return {state: {entries: state.entries, index}, text: state.entries[index]};
}

export function canUndoEditHistory(
  state: EditHistoryState,
  currentText: string,
): boolean {
  return state.index > 0 || currentText !== state.entries[state.index];
}

export function canRedoEditHistory(state: EditHistoryState): boolean {
  return state.index < state.entries.length - 1;
}
