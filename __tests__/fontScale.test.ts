import {
  scaleFontSize,
  scaleLineHeight,
  getHeaderFileNameMaxLength,
  getOpenFileListMaxLength,
  type FontSizeOption,
} from '../src/theme/fontScale';

describe('fontScale', () => {
  it('conserve la taille actuelle pour l’option petite', () => {
    expect(scaleFontSize(17, 'small')).toBe(17);
    expect(scaleLineHeight(17, 26, 'small')).toBe(26);
  });

  it('agrandit le texte pour moyenne et grande', () => {
    expect(scaleFontSize(17, 'medium')).toBe(22);
    expect(scaleFontSize(17, 'large')).toBe(27);
    expect(scaleLineHeight(17, 26, 'large')).toBe(41);
  });

  it('réduit les limites de troncature pour les polices plus grandes', () => {
    expect(getHeaderFileNameMaxLength('small')).toBe(20);
    expect(getHeaderFileNameMaxLength('medium')).toBe(15);
    expect(getHeaderFileNameMaxLength('large')).toBe(13);
    expect(getOpenFileListMaxLength('small')).toBe(25);
    expect(getOpenFileListMaxLength('medium')).toBe(19);
    expect(getOpenFileListMaxLength('large')).toBe(16);
  });
});
