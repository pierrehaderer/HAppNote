import {Image, Pressable, StyleSheet, View} from 'react-native';
import {Labels, useTranslation} from '../i18n';
import {
  HEADER_TOOLBAR_ICON_DISPLAY_SIZE,
  headerIconStyle,
} from '../theme';

const iconUndo = require('../assets/images/undo.png');
const iconRedo = require('../assets/images/redo.png');

type EditHistoryButtonsProps = {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
};

export function EditHistoryButtons({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: EditHistoryButtonsProps) {
  const {t} = useTranslation();
  const iconStyle = headerIconStyle(HEADER_TOOLBAR_ICON_DISPLAY_SIZE);

  return (
    <View style={styles.historyGroup}>
      <Pressable
        style={[
          styles.historyButton,
          !canUndo && styles.historyButtonDisabled,
        ]}
        onPress={onUndo}
        disabled={!canUndo}
        accessibilityRole="button"
        accessibilityLabel={t(Labels.editor.undo)}
        accessibilityState={{disabled: !canUndo}}>
        <Image source={iconUndo} style={iconStyle} />
      </Pressable>
      <Pressable
        style={[
          styles.historyButton,
          !canRedo && styles.historyButtonDisabled,
        ]}
        onPress={onRedo}
        disabled={!canRedo}
        accessibilityRole="button"
        accessibilityLabel={t(Labels.editor.redo)}
        accessibilityState={{disabled: !canRedo}}>
        <Image source={iconRedo} style={iconStyle} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  historyGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  historyButton: {
    width: HEADER_TOOLBAR_ICON_DISPLAY_SIZE,
    height: HEADER_TOOLBAR_ICON_DISPLAY_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyButtonDisabled: {
    opacity: 0.35,
  },
});
