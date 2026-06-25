jest.mock('../src/i18n', () => ({
  Labels: {error: {invalidFileName: 'error.invalidFileName'}},
}));

import {
  DEFAULT_FILE_NAME,
  formatFileNameForOpenList,
  formatFileNameForHeader,
  getSaveAsDisplayName,
  HEADER_FILE_NAME_MAX_LENGTH,
  isDefaultFileName,
  isFileNameTaken,
  isRenameTargetTaken,
  normalizeFileName,
  OPEN_FILE_LIST_MAX_LENGTH,
  sortExistingFileNames,
  sortFileNamesForOpenList,
  stripFileExtensionForDisplay,
  validateFileName,
} from '../src/storage/fileName';

describe('fileName', () => {
  it('retire .txt pour affichage dans Save as', () => {
    expect(stripFileExtensionForDisplay('notes.txt')).toBe('notes');
    expect(stripFileExtensionForDisplay('notes.TXT')).toBe('notes');
    expect(stripFileExtensionForDisplay('sans-extension')).toBe('sans-extension');
  });

  it('n’affiche pas le nom du fichier par défaut dans Save as', () => {
    expect(getSaveAsDisplayName(DEFAULT_FILE_NAME)).toBe('');
    expect(getSaveAsDisplayName('mon-document.txt')).toBe('mon-document');
  });

  it('ajoute .txt automatiquement à la sauvegarde', () => {
    expect(normalizeFileName('mon-document')).toBe('mon-document.txt');
    expect(normalizeFileName('mon-document.txt')).toBe('mon-document.txt');
    expect(validateFileName('  notes  ')).toBe('notes.txt');
  });

  it('réduit la troncature quand la police est plus grande', () => {
    const longName = `${'a'.repeat(25)}.txt`;
    expect(formatFileNameForHeader(longName, 'small')).toBe(`${'a'.repeat(20)}...`);
    expect(formatFileNameForHeader(longName, 'medium')).toBe(`${'a'.repeat(15)}...`);
    expect(formatFileNameForHeader(longName, 'large')).toBe(`${'a'.repeat(13)}...`);
    expect(
      formatFileNameForOpenList(`${'b'.repeat(30)}.txt`, 'Fichier par défaut', 'large'),
    ).toBe(`${'b'.repeat(16)}...`);
  });

  it('tronque le nom affiché dans l’en-tête à 20 caractères', () => {
    const longName = `${'a'.repeat(25)}.txt`;
    expect(formatFileNameForHeader(longName)).toBe(`${'a'.repeat(20)}...`);
    expect(formatFileNameForHeader(longName)).toHaveLength(
      HEADER_FILE_NAME_MAX_LENGTH + 3,
    );
    expect(formatFileNameForHeader('notes.txt')).toBe('notes');
    expect(isDefaultFileName(DEFAULT_FILE_NAME)).toBe(true);
  });

  it('prépare la liste Ouvrir avec le fichier par défaut en premier', () => {
    const sorted = sortFileNamesForOpenList([
      'zebra.txt',
      DEFAULT_FILE_NAME,
      'alpha.txt',
    ]);
    expect(sorted).toEqual([DEFAULT_FILE_NAME, 'alpha.txt', 'zebra.txt']);
    expect(sortFileNamesForOpenList([])).toEqual([DEFAULT_FILE_NAME]);
    expect(sortFileNamesForOpenList(['alpha.txt'])).toEqual([
      DEFAULT_FILE_NAME,
      'alpha.txt',
    ]);
    expect(formatFileNameForOpenList(DEFAULT_FILE_NAME, 'Fichier par défaut')).toBe(
      'Fichier par défaut',
    );
    expect(
      formatFileNameForOpenList(`${'b'.repeat(30)}.txt`, 'Fichier par défaut'),
    ).toBe(`${'b'.repeat(OPEN_FILE_LIST_MAX_LENGTH)}...`);
  });

  it('ne liste le fichier par défaut que s’il existe sur le disque', () => {
    expect(sortExistingFileNames(['alpha.txt'])).toEqual(['alpha.txt']);
    expect(sortExistingFileNames([DEFAULT_FILE_NAME, 'alpha.txt'])).toEqual([
      DEFAULT_FILE_NAME,
      'alpha.txt',
    ]);
  });

  it('détecte un nom de fichier déjà pris', () => {
    expect(isFileNameTaken('notes.txt', ['notes.txt', 'other.txt'])).toBe(true);
    expect(isFileNameTaken('notes.txt', ['NOTES.TXT'])).toBe(true);
    expect(isFileNameTaken('new.txt', ['notes.txt'])).toBe(false);
  });

  it('ignore le fichier courant lors d’un renommage', () => {
    expect(
      isRenameTargetTaken('notes', 'notes.txt', ['notes.txt', 'other.txt']),
    ).toBe(false);
    expect(
      isRenameTargetTaken('other', 'notes.txt', ['notes.txt', 'other.txt']),
    ).toBe(true);
    expect(
      isRenameTargetTaken('other.txt', 'notes.txt', ['notes.txt', 'other.txt']),
    ).toBe(true);
  });
});
