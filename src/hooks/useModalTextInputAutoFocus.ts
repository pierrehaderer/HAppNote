import {useCallback, useEffect, useRef, type RefObject} from 'react';
import {
  InteractionManager,
  Platform,
  type TextInput,
} from 'react-native';

const ANDROID_FOCUS_DELAYS_MS = [0, 120, 280];

/**
 * Focus programmatique fiable pour TextInput dans une Modal React Native.
 * Sur Android récent, autoFocus ou un simple focus() ouvrent parfois la Modal
 * sans afficher le clavier virtuel ; blur + focus différé corrige ce comportement.
 */
export function useModalTextInputAutoFocus(
  visible: boolean,
  inputRef: RefObject<TextInput | null>,
): () => void {
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const cancelPendingFocusRef = useRef<() => void>(() => {});

  const scheduleAndroidFocus = useCallback(() => {
    cancelPendingFocusRef.current();

    const input = inputRef.current;
    if (!input || !visibleRef.current) {
      return;
    }

    input.blur();
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const interaction = InteractionManager.runAfterInteractions(() => {
      requestAnimationFrame(() => {
        if (cancelled || !visibleRef.current) {
          return;
        }
        ANDROID_FOCUS_DELAYS_MS.forEach(delayMs => {
          timers.push(
            setTimeout(() => {
              if (visibleRef.current && inputRef.current) {
                inputRef.current.focus();
              }
            }, delayMs),
          );
        });
      });
    });

    cancelPendingFocusRef.current = () => {
      cancelled = true;
      interaction.cancel();
      timers.forEach(clearTimeout);
    };
  }, [inputRef]);

  const focusInput = useCallback(() => {
    const input = inputRef.current;
    if (!input || !visibleRef.current) {
      return;
    }

    if (Platform.OS === 'android') {
      scheduleAndroidFocus();
      return;
    }

    input.focus();
  }, [inputRef, scheduleAndroidFocus]);

  useEffect(() => {
    if (!visible) {
      cancelPendingFocusRef.current();
      return;
    }

    const timer = setTimeout(focusInput, Platform.OS === 'android' ? 50 : 0);
    return () => {
      clearTimeout(timer);
      cancelPendingFocusRef.current();
    };
  }, [visible, focusInput]);

  return focusInput;
}
