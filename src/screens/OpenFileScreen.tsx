import {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Labels, resolveErrorMessage, useTranslation} from '../i18n';
import {HEADER_BACK_ICON_DISPLAY_SIZE, headerIconStyle, useFontSize} from '../theme';
import {FileListRow} from '../components/FileListRow';
import {listDocumentsWithMetadata, type DocumentEntry} from '../storage/documentStorage';

const iconBack = require('../assets/images/icon-back.png');

type OpenFileScreenProps = {
  onBack: () => void;
  onOpenFile: (fileName: string) => void;
};

export function OpenFileScreen({onBack, onOpenFile}: OpenFileScreenProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const {t, locale} = useTranslation();
  const {fs, fontSizeOption} = useFontSize();
  const [documents, setDocuments] = useState<DocumentEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadFileList = useCallback(async () => {
    setIsLoading(true);
    try {
      const entries = await listDocumentsWithMetadata(t);
      setDocuments(entries);
    } catch (error) {
      Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadFileList();
  }, [loadFileList]);

  const defaultFileLabel = t(Labels.open.defaultFileLabel);

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && styles.containerDark]}
      edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, isDarkMode && styles.headerDark]}>
        <Text style={[styles.title, isDarkMode && styles.textDark, {fontSize: fs(24)}]}>
          {t(Labels.open.title)}
        </Text>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t(Labels.open.back)}>
          <Image
            source={iconBack}
            style={headerIconStyle(HEADER_BACK_ICON_DISPLAY_SIZE)}
          />
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={isDarkMode ? '#f9fafb' : '#374151'}
          />
        </View>
      ) : documents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, isDarkMode && styles.labelDark, {fontSize: fs(16)}]}>
            {t(Labels.open.empty)}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {documents.map(document => (
            <FileListRow
              key={document.fileName}
              fileName={document.fileName}
              modifiedAtMs={document.modifiedAtMs}
              defaultFileLabel={defaultFileLabel}
              fontSizeOption={fontSizeOption}
              locale={locale}
              isDarkMode={isDarkMode}
              onPress={() => onOpenFile(document.fileName)}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerDark: {
    borderBottomColor: '#374151',
  },
  title: {
    flex: 1,
    fontWeight: '700',
    color: '#111827',
    marginRight: 12,
  },
  textDark: {
    color: '#f9fafb',
  },
  labelDark: {
    color: '#9ca3af',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyText: {
    color: '#6b7280',
    textAlign: 'center',
  },
  listContent: {
    paddingVertical: 8,
  },
});
