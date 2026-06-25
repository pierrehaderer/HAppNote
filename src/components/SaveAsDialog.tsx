import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import {Labels, useTranslation} from '../i18n';
import {useFontSize} from '../theme';
import {listDocuments} from '../storage/documentStorage';
import {
  getSaveAsDisplayName,
  isRenameTargetTaken,
  normalizeFileName,
} from '../storage/fileName';

type SaveAsDialogProps = {
  visible: boolean;
  initialFileName: string;
  onCancel: () => void;
  onSave: (fileName: string) => void;
};

export function SaveAsDialog({
  visible,
  initialFileName,
  onCancel,
  onSave,
}: SaveAsDialogProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const {t} = useTranslation();
  const {fs} = useFontSize();
  const [fileName, setFileName] = useState('');
  const [existingFiles, setExistingFiles] = useState<string[]>([]);
  const inputRef = useRef<TextInput>(null);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (visible) {
      setFileName(getSaveAsDisplayName(initialFileName));
    }
  }, [visible, initialFileName]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    let cancelled = false;

    async function loadExistingFiles() {
      try {
        const files = await listDocuments(t);
        if (!cancelled) {
          setExistingFiles(files);
        }
      } catch {
        if (!cancelled) {
          setExistingFiles([]);
        }
      }
    }

    loadExistingFiles();
    return () => {
      cancelled = true;
    };
  }, [visible, t]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const delayMs = Platform.OS === 'android' ? 150 : 50;
    const timer = setTimeout(focusInput, delayMs);
    return () => clearTimeout(timer);
  }, [visible, focusInput]);

  const isFileExisting = useMemo(
    () => isRenameTargetTaken(fileName, initialFileName, existingFiles),
    [fileName, initialFileName, existingFiles],
  );

  const canConfirm =
    normalizeFileName(fileName) !== null && !isFileExisting;

  const handleSave = useCallback(() => {
    if (!canConfirm) {
      return;
    }
    onSave(fileName);
  }, [canConfirm, fileName, onSave]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onShow={focusInput}
      onRequestClose={onCancel}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdropPressable} onPress={onCancel} />
        <View style={[styles.dialog, isDarkMode && styles.dialogDark]}>
          <Text style={[styles.title, isDarkMode && styles.textDark, {fontSize: fs(18)}]}>
            {t(Labels.saveAs.title)}
          </Text>
          <Text style={[styles.label, isDarkMode && styles.labelDark, {fontSize: fs(14)}]}>
            {t(Labels.saveAs.fileNameLabel)}
          </Text>
          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              isDarkMode && styles.inputDark,
              isFileExisting && styles.inputInvalid,
              {fontSize: fs(16)},
            ]}
            value={fileName}
            onChangeText={setFileName}
            placeholder={t(Labels.saveAs.fileNamePlaceholder)}
            placeholderTextColor={isDarkMode ? '#6b7280' : '#9ca3af'}
            autoFocus
            showSoftInputOnFocus
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />
          <View style={styles.feedbackSlot}>
            <Text
              style={[
                styles.feedbackText,
                isDarkMode && styles.feedbackTextDark,
                !isFileExisting && styles.feedbackTextHidden,
                {fontSize: fs(14)},
              ]}>
              {t(Labels.saveAs.fileExists)}
            </Text>
          </View>
          <View style={styles.actions}>
            <Pressable
              style={[styles.button, styles.cancelButton]}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={t(Labels.saveAs.cancel)}>
              <Text style={[styles.cancelButtonText, {fontSize: fs(16)}]}>{t(Labels.saveAs.cancel)}</Text>
            </Pressable>
            <Pressable
              style={[
                styles.button,
                styles.confirmButton,
                !canConfirm && styles.confirmButtonDisabled,
              ]}
              onPress={handleSave}
              disabled={!canConfirm}
              accessibilityRole="button"
              accessibilityState={{disabled: !canConfirm}}
              accessibilityLabel={t(Labels.saveAs.confirm)}>
              <Text style={[styles.confirmButtonText, {fontSize: fs(16)}]}>{t(Labels.saveAs.confirm)}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    marginBottom: 16,
  },
  label: {
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  labelDark: {
    color: '#9ca3af',
  },
  textDark: {
    color: '#f9fafb',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#111827',
  },
  inputDark: {
    borderColor: '#374151',
    backgroundColor: '#111827',
    color: '#f9fafb',
  },
  inputInvalid: {
    borderColor: '#ef4444',
  },
  feedbackSlot: {
    minHeight: 22,
    marginTop: 6,
    marginBottom: 14,
    justifyContent: 'center',
  },
  feedbackText: {
    fontWeight: '600',
    color: '#dc2626',
  },
  feedbackTextDark: {
    color: '#f87171',
  },
  feedbackTextHidden: {
    opacity: 0,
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
    backgroundColor: '#2563eb',
  },
  confirmButtonDisabled: {
    opacity: 0.45,
  },
  confirmButtonText: {
    fontWeight: '600',
    color: '#ffffff',
  },
});
