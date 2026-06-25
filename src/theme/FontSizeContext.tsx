import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  FONT_SIZE_STORAGE_KEY,
  isSupportedFontSize,
  scaleFontSize,
  scaleLineHeight,
  type FontSizeOption,
} from './fontScale';

type FontSizeContextValue = {
  fontSizeOption: FontSizeOption;
  setFontSizeOption: (option: FontSizeOption) => void;
  fs: (baseSize: number) => number;
  flh: (baseFontSize: number, baseLineHeight: number) => number;
};

const FontSizeContext = createContext<FontSizeContextValue | null>(null);

export function FontSizeProvider({children}: {children: ReactNode}) {
  const [fontSizeOption, setFontSizeOptionState] =
    useState<FontSizeOption>('small');

  useEffect(() => {
    let cancelled = false;

    async function loadFontSizeOption() {
      try {
        const stored = await AsyncStorage.getItem(FONT_SIZE_STORAGE_KEY);
        if (!cancelled && isSupportedFontSize(stored)) {
          setFontSizeOptionState(stored);
        }
      } catch {
        // Keep default small size.
      }
    }

    loadFontSizeOption();
    return () => {
      cancelled = true;
    };
  }, []);

  const setFontSizeOption = useCallback(async (nextOption: FontSizeOption) => {
    setFontSizeOptionState(nextOption);
    await AsyncStorage.setItem(FONT_SIZE_STORAGE_KEY, nextOption);
  }, []);

  const fs = useCallback(
    (baseSize: number) => scaleFontSize(baseSize, fontSizeOption),
    [fontSizeOption],
  );

  const flh = useCallback(
    (baseFontSize: number, baseLineHeight: number) =>
      scaleLineHeight(baseFontSize, baseLineHeight, fontSizeOption),
    [fontSizeOption],
  );

  const value = useMemo(
    () => ({fontSizeOption, setFontSizeOption, fs, flh}),
    [fontSizeOption, setFontSizeOption, fs, flh],
  );

  return (
    <FontSizeContext.Provider value={value}>{children}</FontSizeContext.Provider>
  );
}

export function useFontSize(): FontSizeContextValue {
  const context = useContext(FontSizeContext);
  if (!context) {
    throw new Error('useFontSize must be used within FontSizeProvider');
  }
  return context;
}
