import AsyncStorage from '@react-native-async-storage/async-storage';

export const CURRENT_FILE_STORAGE_KEY = '@happnote/currentFileName';

export async function persistCurrentFileName(fileName: string): Promise<void> {
  await AsyncStorage.setItem(CURRENT_FILE_STORAGE_KEY, fileName);
}

export async function getStoredCurrentFileName(): Promise<string | null> {
  return AsyncStorage.getItem(CURRENT_FILE_STORAGE_KEY);
}
