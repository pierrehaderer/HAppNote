import {getAutoSaveIntervalMs} from '../src/storage/autoSaveInterval';

describe('getAutoSaveIntervalMs', () => {
  it('returns 5s for small text', async () => {
    await expect(getAutoSaveIntervalMs('hello')).resolves.toBe(5_000);
  });

  it('returns 10s from 1 MB', async () => {
    const text = 'a'.repeat(1024 * 1024);
    await expect(getAutoSaveIntervalMs(text)).resolves.toBe(10_000);
  });

  it('returns 15s from 5 MB', async () => {
    const text = 'a'.repeat(5 * 1024 * 1024);
    await expect(getAutoSaveIntervalMs(text)).resolves.toBe(15_000);
  });
});
