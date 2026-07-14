import {
  fontSizeIndexFromTapX,
  snapFontSizeIndex,
} from '../src/utils/snapFontSizeIndex';

describe('snapFontSizeIndex', () => {
  const segmentWidth = 100;

  it('snaps to the nearest segment index', () => {
    expect(snapFontSizeIndex(0, segmentWidth, 3)).toBe(0);
    expect(snapFontSizeIndex(49, segmentWidth, 3)).toBe(0);
    expect(snapFontSizeIndex(50, segmentWidth, 3)).toBe(1);
    expect(snapFontSizeIndex(149, segmentWidth, 3)).toBe(1);
    expect(snapFontSizeIndex(150, segmentWidth, 3)).toBe(2);
    expect(snapFontSizeIndex(250, segmentWidth, 3)).toBe(2);
  });

  it('clamps to valid range', () => {
    expect(snapFontSizeIndex(-20, segmentWidth, 3)).toBe(0);
    expect(snapFontSizeIndex(999, segmentWidth, 3)).toBe(2);
  });
});

describe('fontSizeIndexFromTapX', () => {
  const segmentWidth = 100;

  it('selects the segment under the tap', () => {
    expect(fontSizeIndexFromTapX(0, segmentWidth, 3)).toBe(0);
    expect(fontSizeIndexFromTapX(99, segmentWidth, 3)).toBe(0);
    expect(fontSizeIndexFromTapX(100, segmentWidth, 3)).toBe(1);
    expect(fontSizeIndexFromTapX(199, segmentWidth, 3)).toBe(1);
    expect(fontSizeIndexFromTapX(200, segmentWidth, 3)).toBe(2);
  });

  it('clamps to valid range', () => {
    expect(fontSizeIndexFromTapX(-10, segmentWidth, 3)).toBe(0);
    expect(fontSizeIndexFromTapX(999, segmentWidth, 3)).toBe(2);
  });
});
