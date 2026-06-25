import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {Labels, useTranslation} from '../i18n';
import {useFontSize} from '../theme';

type DeleteConfirmDialogProps = {
  visible: boolean;
  fileDisplayName: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteConfirmDialog({
  visible,
  fileDisplayName,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const {t} = useTranslation();
  const {fs} = useFontSize();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropPressable} onPress={onCancel} />
        <View style={[styles.dialog, isDarkMode && styles.dialogDark]}>
          <Text style={[styles.title, isDarkMode && styles.textDark, {fontSize: fs(18)}]}>
            {t(Labels.delete.confirmTitle)}
          </Text>
          <Text style={[styles.message, isDarkMode && styles.messageDark, {fontSize: fs(16)}]}>
            {t(Labels.delete.confirmMessage)}
          </Text>
          <Text
            style={[styles.fileName, isDarkMode && styles.textDark, {fontSize: fs(16)}]}
            numberOfLines={1}>
            {fileDisplayName}
          </Text>
          <View style={styles.actions}>
            <Pressable
              style={[styles.button, styles.cancelButton]}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={t(Labels.delete.cancel)}>
              <Text style={[styles.cancelButtonText, {fontSize: fs(16)}]}>{t(Labels.delete.cancel)}</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.confirmButton]}
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={t(Labels.delete.confirm)}>
              <Text style={[styles.confirmButtonText, {fontSize: fs(16)}]}>{t(Labels.delete.confirm)}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  backdropPressable: {
    ...StyleSheet.absoluteFillObject,
  },
  dialog: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    zIndex: 1,
  },
  dialogDark: {
    backgroundColor: '#1f2937',
  },
  title: {
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  message: {
    color: '#374151',
    marginBottom: 8,
  },
  messageDark: {
    color: '#d1d5db',
  },
  fileName: {
    fontWeight: '600',
    color: '#111827',
    marginBottom: 20,
  },
  textDark: {
    color: '#f9fafb',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: '#e5e7eb',
  },
  cancelButtonText: {
    fontWeight: '600',
    color: '#374151',
  },
  confirmButton: {
    backgroundColor: '#dc2626',
  },
  confirmButtonText: {
    fontWeight: '600',
    color: '#ffffff',
  },
});
