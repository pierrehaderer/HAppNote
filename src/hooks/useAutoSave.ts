import {useEffect, useRef, type RefObject} from 'react';
import type {TranslationKey} from '../i18n';
import {getAutoSaveIntervalMs} from '../storage/autoSaveInterval';
import {saveDocument} from '../storage/documentStorage';
import {runInBackground} from '../utils/backgroundTask';
import {logErrorForDebug} from '../utils/logErrorForDebug';

type TranslateFn = (key: TranslationKey) => string;

type UseAutoSaveOptions = {
  enabled: boolean;
  textRef: RefObject<string>;
  fileNameRef: RefObject<string>;
  lastSavedTextRef: RefObject<string>;
  t: TranslateFn;
};

export function useAutoSave({
  enabled,
  textRef,
  fileNameRef,
  lastSavedTextRef,
  t,
}: UseAutoSaveOptions): void {
  const isSavingRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = (delayMs: number) => {
      if (cancelled) {
        return;
      }
      timer = setTimeout(runAutoSave, delayMs);
    };

    const runAutoSave = () => {
      runInBackground(async () => {
        if (cancelled) {
          return;
        }

        const currentText = textRef.current;
        const currentFileName = fileNameRef.current;
        const intervalMs = await getAutoSaveIntervalMs(currentText);

        if (
          currentText !== lastSavedTextRef.current &&
          !isSavingRef.current
        ) {
          isSavingRef.current = true;
          try {
            await saveDocument(currentText, currentFileName, t);
            lastSavedTextRef.current = currentText;
          } catch (error) {
            logErrorForDebug('autoSave', error);
          } finally {
            isSavingRef.current = false;
          }
        }

        scheduleNext(intervalMs);
      });
    };

    runInBackground(async () => {
      if (cancelled) {
        return;
      }
      scheduleNext(await getAutoSaveIntervalMs(textRef.current));
    });

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [enabled, textRef, fileNameRef, lastSavedTextRef, t]);
}

export function markTextAsSaved(
  lastSavedTextRef: RefObject<string>,
  text: string,
): void {
  lastSavedTextRef.current = text;
}
