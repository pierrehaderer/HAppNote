import {formatDocumentModifiedAt} from '../src/utils/formatDocumentModifiedAt';

describe('formatDocumentModifiedAt', () => {
  it('returns empty string when modifiedAtMs is zero', () => {
    expect(formatDocumentModifiedAt(0, 'fr')).toBe('');
  });

  it('formats date and time according to locale', () => {
    const modifiedAtMs = Date.UTC(2026, 5, 22, 14, 30, 0);
    const formatted = formatDocumentModifiedAt(modifiedAtMs, 'fr');

    expect(formatted).toMatch(/22\/06\/2026/);
    expect(formatted).toMatch(/\d{1,2}:\d{2}/);
  });
});
