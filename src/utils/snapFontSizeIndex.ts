export function snapFontSizeIndex(
  thumbLeft: number,
  segmentWidth: number,
  optionCount: number,
): number {
  if (segmentWidth <= 0 || optionCount <= 0) {
    return 0;
  }
  return Math.min(
    optionCount - 1,
    Math.max(0, Math.round(thumbLeft / segmentWidth)),
  );
}

/** Index du segment cliqué (tap), à partir de la coordonnée X sur la piste. */
export function fontSizeIndexFromTapX(
  tapX: number,
  segmentWidth: number,
  optionCount: number,
): number {
  if (segmentWidth <= 0 || optionCount <= 0) {
    return 0;
  }
  return Math.min(
    optionCount - 1,
    Math.max(0, Math.floor(tapX / segmentWidth)),
  );
}
