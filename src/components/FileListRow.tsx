import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {Locale} from '../i18n/types';
import type {FontSizeOption} from '../theme/fontScale';
import {useFontSize} from '../theme';
import {formatFileNameForOpenList} from '../storage/fileName';
import {formatDocumentModifiedAt} from '../utils/formatDocumentModifiedAt';

type FileListRowProps = {
  fileName: string;
  modifiedAtMs: number;
  defaultFileLabel: string;
  fontSizeOption: FontSizeOption;
  locale: Locale;
  isDarkMode: boolean;
  onPress: () => void;
};

export function FileListRow({
  fileName,
  modifiedAtMs,
  defaultFileLabel,
  fontSizeOption,
  locale,
  isDarkMode,
  onPress,
}: FileListRowProps) {
  const {fs} = useFontSize();
  const displayName = formatFileNameForOpenList(
    fileName,
    defaultFileLabel,
    fontSizeOption,
  );
  const modifiedLabel = formatDocumentModifiedAt(modifiedAtMs, locale);
  const accessibilityLabel = modifiedLabel
    ? `${displayName}, ${modifiedLabel}`
    : displayName;

  return (
    <Pressable
      style={[styles.fileItem, isDarkMode && styles.fileItemDark]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}>
      <View style={styles.fileItemRow}>
        <Text
          style={[styles.fileItemText, isDarkMode && styles.textDark, {fontSize: fs(17)}]}
          numberOfLines={1}>
          {displayName}
        </Text>
        {modifiedLabel ? (
          <Text
            style={[
              styles.modifiedText,
              isDarkMode && styles.modifiedTextDark,
              {fontSize: fs(14)},
            ]}
            numberOfLines={1}>
            {modifiedLabel}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fileItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  fileItemDark: {
    borderBottomColor: '#374151',
  },
  fileItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileItemText: {
    flex: 1,
    flexShrink: 1,
    color: '#111827',
    marginRight: 12,
  },
  textDark: {
    color: '#f9fafb',
  },
  modifiedText: {
    flexShrink: 0,
    color: '#6b7280',
    textAlign: 'right',
  },
  modifiedTextDark: {
    color: '#9ca3af',
  },
});
