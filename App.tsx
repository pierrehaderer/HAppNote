import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {I18nProvider, Labels, resolveErrorMessage, useTranslation} from './src/i18n';
import {SaveAsDialog} from './src/components/SaveAsDialog';
import {NewFileDialog} from './src/components/NewFileDialog';
import {RenameFileDialog} from './src/components/RenameFileDialog';
import {EditHistoryButtons} from './src/components/EditHistoryButtons';
import {APP_DISPLAY_NAME} from './src/constants/app';
import {ConfigurationScreen} from './src/screens/ConfigurationScreen';
import {DeleteFileScreen} from './src/screens/DeleteFileScreen';
import {InformationScreen} from './src/screens/InformationScreen';
import {OpenFileScreen} from './src/screens/OpenFileScreen';
import {
  saveDocument,
  loadLastEditingSession,
  openDocument,
  renameDocument,
} from './src/storage/documentStorage';
import {loadStorageBasePath} from './src/storage/storagePathSettings';
import {
  DEFAULT_FILE_NAME,
  formatFileNameForHeader,
  isDefaultFileName,
  stripFileExtensionForDisplay,
  validateFileName,
} from './src/storage/fileName';
import {persistCurrentFileName} from './src/storage/sessionStorage';
import {markTextAsSaved, useAutoSave} from './src/hooks/useAutoSave';
import {useAndroidEditorKeyboard} from './src/hooks/useAndroidEditorKeyboard';
import {useEditHistory} from './src/hooks/useEditHistory';
import {useMeasuredDropdownWidth} from './src/hooks/useMeasuredDropdownWidth';
import {exitApplication} from './src/utils/exitApplication';
import {
  FontSizeProvider,
  useFontSize,
  headerIconStyle,
  HEADER_MENU_ICON_DISPLAY_SIZE,
} from './src/theme';

const iconMenu = require('./src/assets/images/menu.png');

type Screen = 'editor' | 'configuration' | 'open' | 'delete' | 'information';

const MENU_DROPDOWN_MIN_WIDTH = 160;
const MENU_ITEM_PADDING_HORIZONTAL = 16;
const HEADER_HORIZONTAL_PADDING = 16;

type HeaderMenuProps = {
  isDarkMode: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onDelete: () => void;
  onOpenConfiguration: () => void;
  onOpenInformation: () => void;
  onQuit: () => void;
};

function HeaderMenu({
  isDarkMode,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onNew,
  onOpen,
  onSave,
  onSaveAs,
  onDelete,
  onOpenConfiguration,
  onOpenInformation,
  onQuit,
}: HeaderMenuProps) {
  const {t} = useTranslation();
  const {fs, flh} = useFontSize();
  const menuTextStyle = {
    fontSize: fs(16),
    lineHeight: flh(16, 18),
    ...(Platform.OS === 'android' ? {includeFontPadding: false} : null),
  };
  const menuAnchorRef = useRef<View>(null);
  const [maxDropdownWidth, setMaxDropdownWidth] = useState<number | null>(null);

  const handleNew = useCallback(() => {
    onCloseMenu();
    onNew();
  }, [onCloseMenu, onNew]);

  const handleOpen = useCallback(() => {
    onCloseMenu();
    onOpen();
  }, [onCloseMenu, onOpen]);

  const handleSave = useCallback(() => {
    onCloseMenu();
    onSave();
  }, [onCloseMenu, onSave]);

  const handleSaveAs = useCallback(() => {
    onCloseMenu();
    onSaveAs();
  }, [onCloseMenu, onSaveAs]);

  const handleDelete = useCallback(() => {
    onCloseMenu();
    onDelete();
  }, [onCloseMenu, onDelete]);

  const handleOpenConfiguration = useCallback(() => {
    onCloseMenu();
    onOpenConfiguration();
  }, [onCloseMenu, onOpenConfiguration]);

  const handleOpenInformation = useCallback(() => {
    onCloseMenu();
    onOpenInformation();
  }, [onCloseMenu, onOpenInformation]);

  const handleQuit = useCallback(() => {
    onCloseMenu();
    onQuit();
  }, [onCloseMenu, onQuit]);

  const menuItems = useMemo(
    () => [
      {label: t(Labels.menu.new), onPress: handleNew},
      {label: t(Labels.menu.open), onPress: handleOpen},
      {label: t(Labels.menu.save), onPress: handleSave},
      {label: t(Labels.menu.saveAs), onPress: handleSaveAs},
      {label: t(Labels.menu.delete), onPress: handleDelete},
      {label: t(Labels.menu.configuration), onPress: handleOpenConfiguration},
      {label: t(Labels.menu.information), onPress: handleOpenInformation},
      {label: t(Labels.menu.quit), onPress: handleQuit},
    ],
    [
      t,
      handleNew,
      handleOpen,
      handleSave,
      handleSaveAs,
      handleDelete,
      handleOpenConfiguration,
      handleOpenInformation,
      handleQuit,
    ],
  );

  const menuLabels = useMemo(
    () => menuItems.map(item => item.label),
    [menuItems],
  );

  const {dropdownWidth, widthMeasurer, reportContentWidth, reportRowWidth, resetOpenLayoutWidth} =
    useMeasuredDropdownWidth({
      labels: menuLabels,
      textStyle: menuTextStyle,
      minWidth: MENU_DROPDOWN_MIN_WIDTH,
      itemHorizontalPadding: MENU_ITEM_PADDING_HORIZONTAL,
    });

  useEffect(() => {
    if (!menuOpen) {
      setMaxDropdownWidth(null);
      resetOpenLayoutWidth();
      return;
    }

    const frame = requestAnimationFrame(() => {
      menuAnchorRef.current?.measureInWindow((x, _y, width) => {
        setMaxDropdownWidth(x + width - HEADER_HORIZONTAL_PADDING);
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [menuOpen, resetOpenLayoutWidth]);

  const resolvedDropdownWidth =
    maxDropdownWidth != null
      ? Math.min(dropdownWidth, maxDropdownWidth)
      : dropdownWidth;

  const handleMenuItemTextLayout = useCallback(
    (lines: {width: number}[]) => {
      if (lines.length === 0) {
        return;
      }

      if (lines.length > 1 && maxDropdownWidth != null) {
        reportRowWidth(maxDropdownWidth);
        return;
      }

      const contentWidth = Math.max(...lines.map(line => line.width));
      reportContentWidth(contentWidth);
    },
    [maxDropdownWidth, reportContentWidth, reportRowWidth],
  );

  return (
    <>
      {widthMeasurer}
      <View ref={menuAnchorRef} style={styles.menuAnchor}>
      <Pressable
        style={[
          styles.menuButton,
          {width: HEADER_MENU_ICON_DISPLAY_SIZE, height: HEADER_MENU_ICON_DISPLAY_SIZE},
        ]}
        onPress={onToggleMenu}
        accessibilityRole="button"
        accessibilityLabel={t(Labels.menu.label)}
        accessibilityState={{expanded: menuOpen}}>
        <Image
          source={iconMenu}
          style={headerIconStyle(HEADER_MENU_ICON_DISPLAY_SIZE)}
        />
      </Pressable>
      {menuOpen && (
        <View
          style={[
            styles.dropdown,
            {width: resolvedDropdownWidth, top: HEADER_MENU_ICON_DISPLAY_SIZE + 4},
            isDarkMode && styles.dropdownDark,
          ]}>
          {menuItems.map((item, index) => (
            <Pressable
              key={item.label}
              style={[styles.menuItem, index > 0 && styles.menuItemBorder]}
              onPress={item.onPress}
              accessibilityRole="button"
              accessibilityLabel={item.label}>
              <Text
                style={[
                  styles.menuItemText,
                  isDarkMode && styles.menuItemTextDark,
                  menuTextStyle,
                ]}
                onTextLayout={event =>
                  handleMenuItemTextLayout(event.nativeEvent.lines)
                }>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      </View>
    </>
  );
}

function EditorHeaderTitle({
  fileName,
  isDarkMode,
  menuOpen,
  onPress,
  onCloseMenu,
}: {
  fileName: string;
  isDarkMode: boolean;
  menuOpen: boolean;
  onPress: () => void;
  onCloseMenu: () => void;
}) {
  const {t} = useTranslation();
  const {fs, fontSizeOption} = useFontSize();
  const isDefault = isDefaultFileName(fileName);
  const title = isDefault
    ? APP_DISPLAY_NAME
    : formatFileNameForHeader(fileName, fontSizeOption);
  const accessibilityLabel = isDefault
    ? APP_DISPLAY_NAME
    : stripFileExtensionForDisplay(fileName);

  const handlePress = useCallback(() => {
    if (menuOpen) {
      onCloseMenu();
      return;
    }
    onPress();
  }, [menuOpen, onCloseMenu, onPress]);

  return (
    <Pressable
      style={styles.headerTitlePressable}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={t(Labels.rename.title)}>
      <Text
        style={[
          styles.headerTitle,
          isDefault && styles.headerTitleBold,
          isDarkMode && styles.headerTitleDark,
          {fontSize: fs(17)},
        ]}
        numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
}

function SaveSuccessIndicator() {
  const {t} = useTranslation();
  const {fs, flh} = useFontSize();

  return (
    <View
      style={styles.saveSuccessBanner}
      accessibilityRole="text"
      accessibilityLabel={t(Labels.save.success)}>
      <Text style={[styles.saveSuccessLabel, {fontSize: fs(14)}]}>
        {t(Labels.save.success)}
      </Text>
      <View style={styles.saveSuccessBadge}>
        <Text
          style={[
            styles.saveSuccessCheck,
            {fontSize: fs(18), lineHeight: flh(18, 20)},
          ]}>
          ✓
        </Text>
      </View>
    </View>
  );
}

function AppContent() {
  const isDarkMode = useColorScheme() === 'dark';
  const {t, isReady: isI18nReady} = useTranslation();
  const {fs, flh} = useFontSize();
  const [screen, setScreen] = useState<Screen>('editor');
  const [text, setText] = useState('');
  const [currentFileName, setCurrentFileName] = useState(DEFAULT_FILE_NAME);
  const [isSessionReady, setIsSessionReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveSuccessVisible, setSaveSuccessVisible] = useState(false);
  const [saveAsVisible, setSaveAsVisible] = useState(false);
  const [newFileVisible, setNewFileVisible] = useState(false);
  const [renameVisible, setRenameVisible] = useState(false);
  const hideSuccessTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorInputRef = useRef<TextInput>(null);
  const handleEditorTouchStart = useAndroidEditorKeyboard(
    editorInputRef,
    isSessionReady && screen === 'editor',
  );
  const textRef = useRef(text);
  const currentFileNameRef = useRef(currentFileName);
  const lastSavedTextRef = useRef('');

  useEffect(() => {
    textRef.current = text;
  }, [text]);

  useEffect(() => {
    currentFileNameRef.current = currentFileName;
  }, [currentFileName]);

  useAutoSave({
    enabled: isSessionReady && screen === 'editor',
    textRef,
    fileNameRef: currentFileNameRef,
    lastSavedTextRef,
    t,
  });

  const {
    loadForDocument,
    notifyTextChange,
    undo: undoEdit,
    redo: redoEdit,
    canUndo,
    canRedo,
    clearForDocument,
    migrateDocument,
  } = useEditHistory({
    fileName: currentFileName,
    textRef,
    enabled: isSessionReady && screen === 'editor',
  });

  const handleTextChange = useCallback(
    (value: string) => {
      setText(value);
      notifyTextChange(value);
    },
    [notifyTextChange],
  );

  const handleUndo = useCallback(() => {
    const restored = undoEdit();
    if (restored !== null) {
      setText(restored);
    }
  }, [undoEdit]);

  const handleRedo = useCallback(() => {
    const restored = redoEdit();
    if (restored !== null) {
      setText(restored);
    }
  }, [redoEdit]);
  const dismissKeyboard = useCallback(() => {
    editorInputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const toggleMenu = useCallback(() => {
    setMenuOpen(wasOpen => {
      if (!wasOpen) {
        dismissKeyboard();
      }
      return !wasOpen;
    });
  }, [dismissKeyboard]);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openConfiguration = useCallback(() => setScreen('configuration'), []);
  const closeConfiguration = useCallback(() => setScreen('editor'), []);
  const openInformation = useCallback(() => setScreen('information'), []);
  const closeInformation = useCallback(() => setScreen('editor'), []);
  const openFileList = useCallback(() => setScreen('open'), []);
  const closeFileList = useCallback(() => setScreen('editor'), []);
  const openDeleteList = useCallback(() => setScreen('delete'), []);
  const closeDeleteList = useCallback(() => setScreen('editor'), []);

  const handleQuit = useCallback(() => {
    dismissKeyboard();
    exitApplication();
  }, [dismissKeyboard]);

  const showSaveSuccess = useCallback(() => {
    setSaveSuccessVisible(true);
    if (hideSuccessTimer.current) {
      clearTimeout(hideSuccessTimer.current);
    }
    hideSuccessTimer.current = setTimeout(() => {
      setSaveSuccessVisible(false);
      hideSuccessTimer.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    if (!isI18nReady) {
      return;
    }

    let cancelled = false;

    async function restoreSession() {
      try {
        await loadStorageBasePath();
        const session = await loadLastEditingSession(t);
        if (!cancelled) {
          setCurrentFileName(session.fileName);
          setText(session.content);
          markTextAsSaved(lastSavedTextRef, session.content);
          await loadForDocument(session.fileName, session.content);
        }
      } finally {
        if (!cancelled) {
          setIsSessionReady(true);
        }
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, [isI18nReady, t, loadForDocument]);

  useEffect(() => {
    return () => {
      if (hideSuccessTimer.current) {
        clearTimeout(hideSuccessTimer.current);
      }
    };
  }, []);

  const handleSave = useCallback(async () => {
    try {
      await saveDocument(text, currentFileName, t);
      markTextAsSaved(lastSavedTextRef, text);
      showSaveSuccess();
    } catch (error) {
      Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
    }
  }, [text, currentFileName, showSaveSuccess, t]);

  const focusEditor = useCallback(() => {
    const delayMs = Platform.OS === 'android' ? 200 : 100;
    setTimeout(() => {
      editorInputRef.current?.focus();
    }, delayMs);
  }, []);

  const closeMenuAndRestoreEditor = useCallback(() => {
    setMenuOpen(false);
    focusEditor();
  }, [focusEditor]);

  const openSaveAs = useCallback(() => setSaveAsVisible(true), []);
  const closeSaveAs = useCallback(() => {
    setSaveAsVisible(false);
    focusEditor();
  }, [focusEditor]);
  const openNewFile = useCallback(() => setNewFileVisible(true), []);
  const closeNewFile = useCallback(() => {
    setNewFileVisible(false);
    focusEditor();
  }, [focusEditor]);
  const openRename = useCallback(() => {
    closeMenu();
    setRenameVisible(true);
  }, [closeMenu]);
  const closeRename = useCallback(() => {
    setRenameVisible(false);
    focusEditor();
  }, [focusEditor]);

  useEffect(() => {
    if (!isSessionReady || screen !== 'editor') {
      return;
    }
    focusEditor();
  }, [isSessionReady, screen, focusEditor]);

  const handleSaveAs = useCallback(
    async (fileNameInput: string) => {
      try {
        const fileName = validateFileName(fileNameInput);
        await saveDocument(text, fileName, t);
        setCurrentFileName(fileName);
        markTextAsSaved(lastSavedTextRef, text);
        await migrateDocument(currentFileName, fileName);
        await loadForDocument(fileName, text);
        closeSaveAs();
        showSaveSuccess();
      } catch (error) {
        Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
      }
    },
    [text, currentFileName, closeSaveAs, showSaveSuccess, t, migrateDocument, loadForDocument],
  );

  const handleNewFile = useCallback(
    async (fileNameInput: string) => {
      try {
        const fileName = validateFileName(fileNameInput);
        await saveDocument('', fileName, t);
        setCurrentFileName(fileName);
        setText('');
        markTextAsSaved(lastSavedTextRef, '');
        await loadForDocument(fileName, '');
        closeNewFile();
      } catch (error) {
        Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
      }
    },
    [closeNewFile, t, loadForDocument],
  );

  const handleRename = useCallback(
    async (fileNameInput: string) => {
      try {
        const fileName = await renameDocument(
          currentFileName,
          fileNameInput,
          text,
          t,
        );
        setCurrentFileName(fileName);
        markTextAsSaved(lastSavedTextRef, text);
        await migrateDocument(currentFileName, fileName);
        await loadForDocument(fileName, text);
        closeRename();
      } catch (error) {
        Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
      }
    },
    [currentFileName, text, closeRename, t, migrateDocument, loadForDocument],
  );

  const handleOpenFile = useCallback(
    async (fileName: string) => {
      try {
        const opened = await openDocument(fileName, t);
        setCurrentFileName(opened.fileName);
        setText(opened.content);
        markTextAsSaved(lastSavedTextRef, opened.content);
        await loadForDocument(opened.fileName, opened.content);
        setScreen('editor');
        focusEditor();
      } catch (error) {
        Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
      }
    },
    [focusEditor, t, loadForDocument],
  );

  const handleFileDeleted = useCallback(
    async (fileName: string) => {
      await clearForDocument(fileName);

      if (currentFileName.toLowerCase() !== fileName.toLowerCase()) {
        return;
      }

      setCurrentFileName(DEFAULT_FILE_NAME);
      setText('');
      markTextAsSaved(lastSavedTextRef, '');
      await persistCurrentFileName(DEFAULT_FILE_NAME);
      await loadForDocument(DEFAULT_FILE_NAME, '');
    },
    [currentFileName, clearForDocument, loadForDocument],
  );

  if (screen === 'configuration') {
    return <ConfigurationScreen onBack={closeConfiguration} />;
  }

  if (screen === 'information') {
    return <InformationScreen onBack={closeInformation} />;
  }

  if (screen === 'open') {
    return (
      <OpenFileScreen onBack={closeFileList} onOpenFile={handleOpenFile} />
    );
  }

  if (screen === 'delete') {
    return (
      <DeleteFileScreen onBack={closeDeleteList} onDeleted={handleFileDeleted} />
    );
  }

  if (!isSessionReady) {
    return (
      <SafeAreaView
        style={[styles.container, isDarkMode && styles.containerDark]}
        edges={['top', 'left', 'right']}
      />
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && styles.containerDark]}
      edges={['top', 'left', 'right']}>
      <View style={styles.appBody}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <EditorHeaderTitle
          fileName={currentFileName}
          isDarkMode={isDarkMode}
          menuOpen={menuOpen}
          onPress={openRename}
          onCloseMenu={closeMenuAndRestoreEditor}
        />
        <View style={styles.headerRight}>
          {saveSuccessVisible && <SaveSuccessIndicator />}
          <EditHistoryButtons
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
          />
          <HeaderMenu
            isDarkMode={isDarkMode}
            menuOpen={menuOpen}
            onToggleMenu={toggleMenu}
            onCloseMenu={closeMenu}
            onNew={openNewFile}
            onOpen={openFileList}
            onSave={handleSave}
            onSaveAs={openSaveAs}
            onDelete={openDeleteList}
            onOpenConfiguration={openConfiguration}
            onOpenInformation={openInformation}
            onQuit={handleQuit}
          />
        </View>
      </View>
      <NewFileDialog
        visible={newFileVisible}
        onCancel={closeNewFile}
        onCreate={handleNewFile}
      />
      <SaveAsDialog
        visible={saveAsVisible}
        initialFileName={currentFileName}
        onCancel={closeSaveAs}
        onSave={handleSaveAs}
      />
      <RenameFileDialog
        visible={renameVisible}
        currentFileName={currentFileName}
        onCancel={closeRename}
        onRename={handleRename}
      />
      <KeyboardAvoidingView
        style={styles.editorContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TextInput
          ref={editorInputRef}
          style={[
            styles.editor,
            isDarkMode && styles.editorDark,
            {fontSize: fs(17), lineHeight: flh(17, 26)},
          ]}
          value={text}
          onChangeText={handleTextChange}
          onTouchStart={handleEditorTouchStart}
          onFocus={() => {
            if (menuOpen) {
              closeMenu();
            }
          }}
          placeholder={t(Labels.editor.placeholder)}
          placeholderTextColor={isDarkMode ? '#6b7280' : '#9ca3af'}
          multiline
          scrollEnabled
          textAlignVertical="top"
          autoCorrect
          autoCapitalize="sentences"
          showSoftInputOnFocus
        />
      </KeyboardAvoidingView>
      {menuOpen && (
        <Pressable
          style={styles.menuDismissOverlay}
          onPress={closeMenuAndRestoreEditor}
          accessibilityRole="button"
          accessibilityLabel={t(Labels.menu.close)}
        />
      )}
      </View>
    </SafeAreaView>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <FontSizeProvider>
          <AppContent />
        </FontSizeProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  containerDark: {
    backgroundColor: '#111827',
  },
  appBody: {
    flex: 1,
  },
  menuDismissOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  headerTitlePressable: {
    flex: 1,
    marginRight: 12,
  },
  headerTitle: {
    color: '#374151',
  },
  headerTitleBold: {
    fontWeight: '700',
  },
  headerTitleDark: {
    color: '#f9fafb',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  saveSuccessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    marginRight: 10,
  },
  saveSuccessLabel: {
    fontWeight: '600',
    color: '#374151',
    marginRight: 8,
  },
  saveSuccessBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveSuccessCheck: {
    color: '#ffffff',
    fontWeight: '700',
  },
  menuAnchor: {
    position: 'relative',
    zIndex: 11,
    elevation: 11,
  },
  menuButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdown: {
    position: 'absolute',
    right: 0,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
    zIndex: 3,
  },
  dropdownDark: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  menuItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  menuItemText: {
    color: '#111827',
    flexShrink: 0,
  },
  menuItemTextDark: {
    color: '#f9fafb',
  },
  editorContainer: {
    flex: 1,
  },
  editor: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
    color: '#111827',
  },
  editorDark: {
    color: '#f9fafb',
  },
});

export default App;
