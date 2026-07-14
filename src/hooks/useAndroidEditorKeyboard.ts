import {useCallback, useEffect, useRef, type RefObject} from 'react';
import {Keyboard, Platform, type TextInput} from 'react-native';

/**
 * Sur Android (notamment API 24–28), fermer le clavier laisse parfois le TextInput
 * focalisé sans IME : un tap sur la zone de texte ne rouvre pas le clavier.
 * Ce hook blur à la fermeture du clavier et force blur+focus au tap si nécessaire.
 */
export function useAndroidEditorKeyboard(
  inputRef: RefObject<TextInput | null>,
  enabled: boolean,
): () => void {
  const keyboardVisibleRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android' || !enabled) {
      return;
    }

    const showListener = Keyboard.addListener('keyboardDidShow', () => {
      keyboardVisibleRef.current = true;
    });
    const hideListener = Keyboard.addListener('keyboardDidHide', () => {
      keyboardVisibleRef.current = false;
      inputRef.current?.blur();
    });

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, [enabled, inputRef]);

  const handleTouchStart = useCallback(() => {
    if (Platform.OS !== 'android' || !enabled || keyboardVisibleRef.current) {
      return;
    }

    const input = inputRef.current;
    if (!input) {
      return;
    }

    input.blur();
    setTimeout(() => {
      input.focus();
    }, 50);
  }, [enabled, inputRef]);

  return handleTouchStart;
}
