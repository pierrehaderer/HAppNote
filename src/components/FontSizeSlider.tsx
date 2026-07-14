import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import {Labels, useTranslation} from '../i18n';
import {
  getFontSizeLabel,
  SELECTABLE_FONT_SIZES,
  type FontSizeOption,
} from '../theme';
import {snapFontSizeIndex, fontSizeIndexFromTapX} from '../utils/snapFontSizeIndex';

type FontSizeSliderProps = {
  value: FontSizeOption;
  onChange: (option: FontSizeOption) => void;
  isDarkMode: boolean;
  fontSize: number;
};

export function FontSizeSlider({
  value,
  onChange,
  isDarkMode,
  fontSize,
}: FontSizeSliderProps) {
  const {t} = useTranslation();
  const [trackWidth, setTrackWidth] = useState(0);
  const [thumbLeft, setThumbLeft] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const thumbLeftRef = useRef(0);
  const dragStartLeftRef = useRef(0);
  const tapXRef = useRef(0);

  const TAP_THRESHOLD = 8;

  const optionCount = SELECTABLE_FONT_SIZES.length;
  const segmentWidth = trackWidth > 0 ? trackWidth / optionCount : 0;
  const valueIndex = SELECTABLE_FONT_SIZES.indexOf(value);

  useEffect(() => {
    thumbLeftRef.current = thumbLeft;
  }, [thumbLeft]);

  useEffect(() => {
    if (!isDragging && segmentWidth > 0 && valueIndex >= 0) {
      setThumbLeft(valueIndex * segmentWidth);
    }
  }, [isDragging, segmentWidth, valueIndex]);

  const handleTrackLayout = useCallback((event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  }, []);

  const clampThumbLeft = useCallback(
    (left: number) => {
      const maxLeft = Math.max(0, trackWidth - segmentWidth);
      return Math.min(maxLeft, Math.max(0, left));
    },
    [segmentWidth, trackWidth],
  );

  const finishDrag = useCallback(
    (gestureDx: number, tapX: number) => {
      const isTap = Math.abs(gestureDx) < TAP_THRESHOLD;
      const index = isTap
        ? fontSizeIndexFromTapX(tapX, segmentWidth, optionCount)
        : snapFontSizeIndex(
            clampThumbLeft(dragStartLeftRef.current + gestureDx),
            segmentWidth,
            optionCount,
          );
      setIsDragging(false);
      setThumbLeft(index * segmentWidth);
      onChange(SELECTABLE_FONT_SIZES[index]);
    },
    [clampThumbLeft, onChange, optionCount, segmentWidth],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: evt => {
          dragStartLeftRef.current = thumbLeftRef.current;
          tapXRef.current = evt.nativeEvent.locationX;
          setIsDragging(true);
        },
        onPanResponderMove: (_, gesture) => {
          setThumbLeft(clampThumbLeft(dragStartLeftRef.current + gesture.dx));
        },
        onPanResponderRelease: (_, gesture) => {
          finishDrag(gesture.dx, tapXRef.current);
        },
        onPanResponderTerminate: (_, gesture) => {
          finishDrag(gesture.dx, tapXRef.current);
        },
      }),
    [clampThumbLeft, finishDrag],
  );

  const activeIndex = snapFontSizeIndex(thumbLeft, segmentWidth, optionCount);
  const thumbLabel = getFontSizeLabel(SELECTABLE_FONT_SIZES[activeIndex], t);

  const trackStyle: ViewStyle[] = [
    styles.track,
    isDarkMode && styles.trackDark,
  ];
  const thumbStyle: ViewStyle[] = [
    styles.thumb,
    isDarkMode && styles.thumbDark,
    segmentWidth > 0 ? {width: segmentWidth, transform: [{translateX: thumbLeft}]} : null,
  ];

  return (
    <View
      style={trackStyle}
      onLayout={handleTrackLayout}
      accessibilityRole="adjustable"
      accessibilityLabel={t(Labels.config.fontSize)}
      accessibilityValue={{text: getFontSizeLabel(value, t)}}
      {...panResponder.panHandlers}>
      <View style={styles.labelsRow} pointerEvents="none">
        {SELECTABLE_FONT_SIZES.map(option => (
          <View key={option} style={styles.labelCell}>
            <Text
              style={[
                styles.label,
                isDarkMode && styles.labelDark,
                {fontSize},
              ]}
              numberOfLines={1}>
              {getFontSizeLabel(option, t)}
            </Text>
          </View>
        ))}
      </View>
      {segmentWidth > 0 && (
        <View style={thumbStyle} pointerEvents="none">
          <Text style={[styles.thumbLabel, {fontSize}]} numberOfLines={1}>
            {thumbLabel}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'relative',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    minHeight: 44,
    overflow: 'hidden',
  },
  trackDark: {
    borderColor: '#374151',
    backgroundColor: '#1f2937',
  },
  labelsRow: {
    flexDirection: 'row',
    minHeight: 44,
  },
  labelCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 12,
  },
  label: {
    color: '#6b7280',
    textAlign: 'center',
  },
  labelDark: {
    color: '#9ca3af',
  },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  thumbDark: {
    backgroundColor: '#6b7280',
  },
  thumbLabel: {
    color: '#ffffff',
    fontWeight: '600',
    textAlign: 'center',
  },
});
