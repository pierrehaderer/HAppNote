import {APP_AUTHOR, APP_VERSION} from '../src/constants/app';
import {formatBuildDate} from '../src/utils/appInfo';

describe('appInfo', () => {
  it('expose l’auteur et la version depuis app.json', () => {
    expect(APP_AUTHOR).toBe('Pierre Haderer');
    expect(APP_VERSION).toBe('1.0.0');
  });

  it('formate la date de build selon la locale', () => {
    expect(formatBuildDate('2026-06-23', 'fr')).toContain('2026');
    expect(formatBuildDate('', 'fr')).toBe('—');
  });
});
