import {
  DEFAULT_STORAGE_BASE,
  formatStoragePath,
  isValidStorageBasePath,
  normalizeStorageBasePath,
} from '../src/storage/storagePath';

describe('storagePath', () => {
  it('uses Documents/HAppNotes as default full path', () => {
    expect(formatStoragePath(DEFAULT_STORAGE_BASE)).toBe('Documents/HAppNotes');
  });

  it('normalizes slashes and whitespace', () => {
    expect(normalizeStorageBasePath(' Download ')).toBe('Download');
    expect(normalizeStorageBasePath('Documents/Backup')).toBe('Documents/Backup');
    expect(normalizeStorageBasePath('\\Documents\\Archive\\')).toBe(
      'Documents/Archive',
    );
  });

  it('rejects invalid paths', () => {
    expect(isValidStorageBasePath('')).toBe(false);
    expect(isValidStorageBasePath('..')).toBe(false);
    expect(isValidStorageBasePath('Documents/..')).toBe(false);
    expect(isValidStorageBasePath('HAppNotes')).toBe(false);
    expect(isValidStorageBasePath('bad:name')).toBe(false);
  });
});
