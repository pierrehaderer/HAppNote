import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearEditHistory,
  editHistoryStorageKey,
  loadEditHistory,
  migrateEditHistory,
  resolveEditHistoryForDocument,
  saveEditHistory,
} from '../src/storage/editHistoryStorage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));

describe('editHistoryStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('utilise une clé par fichier dans le stockage applicatif', () => {
    expect(editHistoryStorageKey('notes.txt')).toBe(
      '@happnote/editHistory/notes.txt',
    );
    expect(editHistoryStorageKey('a b.txt')).toBe(
      '@happnote/editHistory/a%20b.txt',
    );
  });

  it('sauvegarde et recharge un historique', async () => {
    const state = {entries: ['', 'hello'], index: 1};
    await saveEditHistory('notes.txt', state);

    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify(state));
    await expect(loadEditHistory('notes.txt')).resolves.toEqual(state);
  });

  it('réinitialise si le contenu ne correspond pas', async () => {
    const stored = {entries: ['old'], index: 0};
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(
      JSON.stringify(stored),
    );

    const resolved = await resolveEditHistoryForDocument('notes.txt', 'new');
    expect(resolved).toEqual({entries: ['new'], index: 0});
    expect(AsyncStorage.setItem).toHaveBeenCalled();
  });

  it('migre l’historique lors d’un renommage', async () => {
    const state = {entries: ['a', 'ab'], index: 1};
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify(state));

    await migrateEditHistory('old.txt', 'new.txt');

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      editHistoryStorageKey('new.txt'),
      JSON.stringify(state),
    );
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith(
      editHistoryStorageKey('old.txt'),
    );
  });

  it('supprime l’historique d’un fichier', async () => {
    await clearEditHistory('notes.txt');
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith(
      editHistoryStorageKey('notes.txt'),
    );
  });
});
