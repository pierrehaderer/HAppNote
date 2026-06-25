import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {
  StyleSheet,
  Text,
  type TextLayoutLine,
  type TextStyle,
  View,
} from 'react-native';

type UseMeasuredDropdownWidthOptions = {
  labels: readonly string[];
  textStyle: TextStyle;
  minWidth: number;
  itemHorizontalPadding: number;
  safetyBuffer?: number;
};

type UseMeasuredDropdownWidthResult = {
  dropdownWidth: number;
  widthMeasurer: ReactNode;
  reportContentWidth: (contentWidth: number) => void;
  reportRowWidth: (rowWidth: number) => void;
  resetOpenLayoutWidth: () => void;
};

function maxLineWidth(lines: readonly TextLayoutLine[]): number {
  if (lines.length === 0) {
    return 0;
  }
  return Math.max(...lines.map(line => line.width));
}

export function useMeasuredDropdownWidth({
  labels,
  textStyle,
  minWidth,
  itemHorizontalPadding,
  safetyBuffer = 16,
}: UseMeasuredDropdownWidthOptions): UseMeasuredDropdownWidthResult {
  const [measuredWidth, setMeasuredWidth] = useState(minWidth);
  const [openLayoutWidth, setOpenLayoutWidth] = useState(0);
  const rowWidthsRef = useRef(new Map<string, number>());

  useEffect(() => {
    rowWidthsRef.current.clear();
    setMeasuredWidth(minWidth);
    setOpenLayoutWidth(0);
  }, [
    labels,
    textStyle.fontSize,
    textStyle.lineHeight,
    minWidth,
    itemHorizontalPadding,
    safetyBuffer,
  ]);

  const rowWidthFromContent = useCallback(
    (contentWidth: number) =>
      Math.ceil(contentWidth) + itemHorizontalPadding * 2 + safetyBuffer,
    [itemHorizontalPadding, safetyBuffer],
  );

  const updateMeasuredWidth = useCallback(() => {
    if (rowWidthsRef.current.size < labels.length) {
      return;
    }

    const widths = labels.map(label => rowWidthsRef.current.get(label) ?? 0);
    const maxRowWidth = Math.max(...widths);
    if (maxRowWidth <= 0) {
      return;
    }

    setMeasuredWidth(Math.max(minWidth, maxRowWidth));
  }, [labels, minWidth]);

  const handleLabelTextLayout = useCallback(
    (label: string, lines: readonly TextLayoutLine[]) => {
      const contentWidth = maxLineWidth(lines);
      if (contentWidth <= 0) {
        return;
      }
      rowWidthsRef.current.set(label, rowWidthFromContent(contentWidth));
      updateMeasuredWidth();
    },
    [rowWidthFromContent, updateMeasuredWidth],
  );

  const reportContentWidth = useCallback(
    (contentWidth: number) => {
      if (contentWidth <= 0) {
        return;
      }
      setOpenLayoutWidth(current =>
        Math.max(current, rowWidthFromContent(contentWidth)),
      );
    },
    [rowWidthFromContent],
  );

  const reportRowWidth = useCallback((rowWidth: number) => {
    if (rowWidth <= 0) {
      return;
    }
    setOpenLayoutWidth(current => Math.max(current, Math.ceil(rowWidth)));
  }, []);

  const resetOpenLayoutWidth = useCallback(() => {
    setOpenLayoutWidth(0);
  }, []);

  const widthMeasurer = (
    <View
      style={styles.measurerContainer}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {labels.map(label => (
        <Text
          key={label}
          style={[textStyle, styles.measurerText]}
          onTextLayout={event =>
            handleLabelTextLayout(label, event.nativeEvent.lines)
          }>
          {label}
        </Text>
      ))}
    </View>
  );

  const dropdownWidth = Math.max(minWidth, measuredWidth, openLayoutWidth);

  return {
    dropdownWidth,
    widthMeasurer,
    reportContentWidth,
    reportRowWidth,
    resetOpenLayoutWidth,
  };
}

const styles = StyleSheet.create({
  measurerContainer: {
    position: 'absolute',
    opacity: 0,
    top: 0,
    left: -10000,
    width: 10000,
    alignItems: 'flex-start',
  },
  measurerText: {
    flexShrink: 0,
    alignSelf: 'flex-start',
  },
});
