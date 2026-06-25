import {useCallback, useEffect, useRef, useState, type RefObject} from 'react';
import {
  canRedoEditHistory,
  canUndoEditHistory,
  commitEditHistoryEntry,
  redoEditHistory,
  undoEditHistory,
  type EditHistoryState,
} from '../storage/editHistory';
import {
  clearEditHistory,
  migrateEditHistory,
  resolveEditHistoryForDocument,
  saveEditHistory,
} from '../storage/editHistoryStorage';
import {logErrorForDebug} from '../utils/logErrorForDebug';

const HISTORY_COMMIT_DELAY_MS = 500;
const HISTORY_SAVE_DELAY_MS = 300;

type UseEditHistoryOptions = {
  fileName: string;
  textRef: RefObject<string>;
  enabled: boolean;
};

type UseEditHistoryResult = {
  loadForDocument: (fileName: string, content: string) => Promise<void>;
  notifyTextChange: (text: string) => void;
  undo: () => string | null;
  redo: () => string | null;
  canUndo: boolean;
  canRedo: boolean;
  clearForDocument: (fileName: string) => Promise<void>;
  migrateDocument: (fromFileName: string, toFileName: string) => Promise<void>;
};

export function useEditHistory({
  fileName,
  textRef,
  enabled,
}: UseEditHistoryOptions): UseEditHistoryResult {
  const historyRef = useRef<EditHistoryState>({entries: [''], index: 0});
  const activeFileRef = useRef(fileName);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipCommitRef = useRef(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncAvailability = useCallback(
    (currentText?: string) => {
      const state = historyRef.current;
      const text = currentText ?? textRef.current;
      setCanUndo(canUndoEditHistory(state, text));
      setCanRedo(canRedoEditHistory(state));
    },
    [textRef],
  );

  const schedulePersist = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      const activeFile = activeFileRef.current;
      saveEditHistory(activeFile, historyRef.current).catch(error => {
        logErrorForDebug('editHistory persist', error);
      });
    }, HISTORY_SAVE_DELAY_MS);
  }, []);

  const applyHistoryState = useCallback(
    (state: EditHistoryState, activeFile: string, currentText?: string) => {
      historyRef.current = state;
      activeFileRef.current = activeFile;
      syncAvailability(currentText);
      schedulePersist();
    },
    [schedulePersist, syncAvailability],
  );

  const commitPendingEntry = useCallback(
    (text: string) => {
      const nextState = commitEditHistoryEntry(historyRef.current, text);
      if (nextState === historyRef.current) {
        return;
      }
      historyRef.current = nextState;
      syncAvailability();
      schedulePersist();
    },
    [schedulePersist, syncAvailability],
  );

  const loadForDocument = useCallback(
    async (nextFileName: string, content: string) => {
      if (commitTimerRef.current) {
        clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
      }

      try {
        const state = await resolveEditHistoryForDocument(nextFileName, content);
        applyHistoryState(state, nextFileName, content);
      } catch (error) {
        logErrorForDebug('editHistory load', error);
        applyHistoryState({entries: [content], index: 0}, nextFileName, content);
      }
    },
    [applyHistoryState],
  );

  const notifyTextChange = useCallback(
    (text: string) => {
      if (skipCommitRef.current) {
        skipCommitRef.current = false;
        syncAvailability(text);
        return;
      }

      syncAvailability(text);

      if (commitTimerRef.current) {
        clearTimeout(commitTimerRef.current);
      }

      commitTimerRef.current = setTimeout(() => {
        commitTimerRef.current = null;
        commitPendingEntry(text);
      }, HISTORY_COMMIT_DELAY_MS);
    },
    [commitPendingEntry, syncAvailability],
  );

  const undo = useCallback((): string | null => {
    if (commitTimerRef.current) {
      clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }

    const state = historyRef.current;
    const currentText = textRef.current;

    if (currentText !== state.entries[state.index]) {
      skipCommitRef.current = true;
      syncAvailability(state.entries[state.index]);
      return state.entries[state.index];
    }

    const result = undoEditHistory(state);
    if (!result) {
      return null;
    }

    historyRef.current = result.state;
    skipCommitRef.current = true;
    syncAvailability(result.text);
    schedulePersist();
    return result.text;
  }, [schedulePersist, syncAvailability, textRef]);

  const redo = useCallback((): string | null => {
    if (commitTimerRef.current) {
      clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }

    const result = redoEditHistory(historyRef.current);
    if (!result) {
      return null;
    }

    historyRef.current = result.state;
    skipCommitRef.current = true;
    syncAvailability(result.text);
    schedulePersist();
    return result.text;
  }, [schedulePersist, syncAvailability]);

  const clearForDocument = useCallback(async (targetFileName: string) => {
    try {
      await clearEditHistory(targetFileName);
    } catch (error) {
      logErrorForDebug('editHistory clear', error);
    }
  }, []);

  const migrateDocument = useCallback(
    async (fromFileName: string, toFileName: string) => {
      try {
        await migrateEditHistory(fromFileName, toFileName);
      } catch (error) {
        logErrorForDebug('editHistory migrate', error);
      }
    },
    [],
  );

  useEffect(() => {
    activeFileRef.current = fileName;
  }, [fileName]);

  useEffect(() => {
    return () => {
      if (commitTimerRef.current) {
        clearTimeout(commitTimerRef.current);
      }
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (commitTimerRef.current) {
        clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
      }
    }
  }, [enabled]);

  return {
    loadForDocument,
    notifyTextChange,
    undo,
    redo,
    canUndo,
    canRedo,
    clearForDocument,
    migrateDocument,
  };
}
