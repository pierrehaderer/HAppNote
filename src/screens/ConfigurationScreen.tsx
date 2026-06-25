import {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  getLocaleNativeLabel,
  Labels,
  resolveErrorMessage,
  SELECTABLE_LOCALES,
  useTranslation,
  type Locale,
} from '../i18n';
import {FontSizeSlider} from '../components/FontSizeSlider';
import {APP_FOLDER} from '../storage/storagePath';
import {
  changeStorageBasePath,
  loadStorageBasePath,
} from '../storage/storagePathSettings';
import {
  HEADER_BACK_ICON_DISPLAY_SIZE,
  headerIconStyle,
  useFontSize,
} from '../theme';

const iconBack = require('../assets/images/icon-back.png');

type ConfigurationScreenProps = {
  onBack: () => void;
};

export function ConfigurationScreen({onBack}: ConfigurationScreenProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const {locale, setLocale, t} = useTranslation();
  const {fontSizeOption, setFontSizeOption, fs} = useFontSize();
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [storageBasePath, setStorageBasePath] = useState('Documents');
  const [storageDraft, setStorageDraft] = useState('Documents');
  const [storageSaving, setStorageSaving] = useState(false);
  const [storageSavedVisible, setStorageSavedVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadStorageDirectory() {
      try {
        const basePath = await loadStorageBasePath();
        if (!cancelled) {
          setStorageBasePath(basePath);
          setStorageDraft(basePath);
        }
      } catch {
        // Keep default Documents path in the UI.
      }
    }

    loadStorageDirectory();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleApplyStorageDirectory = useCallback(async () => {
    if (storageDraft.trim() === storageBasePath) {
      return;
    }

    setStorageSaving(true);
    setStorageSavedVisible(false);
    try {
      await changeStorageBasePath(storageDraft);
      const normalized = await loadStorageBasePath();
      setStorageBasePath(normalized);
      setStorageDraft(normalized);
      setStorageSavedVisible(true);
    } catch (error) {
      Alert.alert(t(Labels.error.title), resolveErrorMessage(error, t));
    } finally {
      setStorageSaving(false);
    }
  }, [storageBasePath, storageDraft, t]);

  const handleSelectLanguage = useCallback(
    (nextLocale: Locale) => {
      setLocale(nextLocale);
      setLanguageMenuOpen(false);
    },
    [setLocale],
  );

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && styles.containerDark]}
      edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, isDarkMode && styles.headerDark]}>
        <Text
          style={[
            styles.title,
            isDarkMode && styles.textDark,
            {fontSize: fs(24)},
          ]}>
          {t(Labels.config.title)}
        </Text>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t(Labels.config.back)}>
          <Image
            source={iconBack}
            style={headerIconStyle(HEADER_BACK_ICON_DISPLAY_SIZE)}
          />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text
          style={[
            styles.fieldLabel,
            isDarkMode && styles.labelDark,
            {fontSize: fs(14)},
          ]}>
          {t(Labels.config.language)}
        </Text>
        <View style={styles.dropdownAnchor}>
          <Pressable
            style={[styles.dropdownTrigger, isDarkMode && styles.dropdownTriggerDark]}
            onPress={() => setLanguageMenuOpen(open => !open)}
            accessibilityRole="button"
            accessibilityLabel={t(Labels.config.language)}
            accessibilityState={{expanded: languageMenuOpen}}>
            <Text
              style={[
                styles.dropdownValue,
                isDarkMode && styles.textDark,
                {fontSize: fs(16)},
              ]}>
              {getLocaleNativeLabel(locale)}
            </Text>
            <Text
              style={[
                styles.dropdownChevron,
                isDarkMode && styles.textDark,
                {fontSize: fs(12)},
              ]}>
              {languageMenuOpen ? '▲' : '▼'}
            </Text>
          </Pressable>
          {languageMenuOpen && (
            <View style={[styles.dropdownMenu, isDarkMode && styles.dropdownMenuDark]}>
              {SELECTABLE_LOCALES.map(optionLocale => (
                <Pressable
                  key={optionLocale}
                  style={[
                    styles.dropdownOption,
                    locale === optionLocale && styles.dropdownOptionSelected,
                    locale === optionLocale &&
                      isDarkMode &&
                      styles.dropdownOptionSelectedDark,
                  ]}
                  onPress={() => handleSelectLanguage(optionLocale)}
                  accessibilityRole="button"
                  accessibilityState={{selected: locale === optionLocale}}>
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      isDarkMode && styles.textDark,
                      locale === optionLocale && styles.dropdownOptionTextSelected,
                      {fontSize: fs(16)},
                    ]}
                    numberOfLines={1}>
                    {getLocaleNativeLabel(optionLocale)}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <Text
          style={[
            styles.fieldLabel,
            styles.fieldLabelSpaced,
            isDarkMode && styles.labelDark,
            {fontSize: fs(14)},
          ]}>
          {t(Labels.config.fontSize)}
        </Text>
        <FontSizeSlider
          value={fontSizeOption}
          onChange={setFontSizeOption}
          isDarkMode={isDarkMode}
          fontSize={fs(16)}
        />

        <Text
          style={[
            styles.fieldLabel,
            styles.fieldLabelSpaced,
            isDarkMode && styles.labelDark,
            {fontSize: fs(14)},
          ]}>
          {t(Labels.config.storageDirectory)}
        </Text>
        <View
          style={[
            styles.storageControl,
            isDarkMode && styles.storageControlDark,
          ]}>
          <View style={styles.storageInputGroup}>
            <TextInput
              style={[
                styles.storageInput,
                isDarkMode && styles.storageInputDark,
                {fontSize: fs(16)},
              ]}
              value={storageDraft}
              onChangeText={text => {
                setStorageDraft(text);
                setStorageSavedVisible(false);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!storageSaving}
              numberOfLines={1}
              accessibilityLabel={t(Labels.config.storageDirectory)}
            />
            <Text
              style={[
                styles.storageSuffix,
                isDarkMode && styles.labelDark,
                {fontSize: fs(13)},
              ]}
              numberOfLines={1}>
              /{APP_FOLDER}
            </Text>
          </View>
          <View
            style={[
              styles.storageApplyDivider,
              isDarkMode && styles.storageApplyDividerDark,
            ]}
          />
          <Pressable
            style={[
              styles.storageApplyButton,
              (storageSaving || storageDraft.trim() === storageBasePath) &&
                styles.storageApplyButtonDisabled,
            ]}
            onPress={handleApplyStorageDirectory}
            disabled={storageSaving || storageDraft.trim() === storageBasePath}
            accessibilityRole="button"
            accessibilityLabel={t(Labels.config.storageDirectoryApply)}>
            {storageSaving ? (
              <ActivityIndicator
                size="small"
                color={isDarkMode ? '#f9fafb' : '#111827'}
              />
            ) : (
              <Text
                style={[
                  styles.storageApplyButtonText,
                  storageSavedVisible && styles.storageApplyButtonTextSaved,
                  isDarkMode && styles.textDark,
                  {fontSize: fs(14)},
                ]}
                numberOfLines={1}>
                {storageSavedVisible ? '✓' : 'OK'}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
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
  content: {
    padding: 16,
  },
  fieldLabel: {
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  fieldLabelSpaced: {
    marginTop: 16,
  },
  labelDark: {
    color: '#9ca3af',
  },
  textDark: {
    color: '#f9fafb',
  },
  dropdownAnchor: {
    position: 'relative',
    zIndex: 2,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  dropdownTriggerDark: {
    borderColor: '#374151',
    backgroundColor: '#1f2937',
  },
  dropdownValue: {
    color: '#111827',
  },
  dropdownChevron: {
    color: '#6b7280',
    marginLeft: 12,
  },
  dropdownMenu: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  dropdownMenuDark: {
    borderColor: '#374151',
    backgroundColor: '#1f2937',
  },
  dropdownOption: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownOptionSelected: {
    backgroundColor: '#eff6ff',
  },
  dropdownOptionSelectedDark: {
    backgroundColor: '#1e3a5f',
  },
  dropdownOptionText: {
    color: '#111827',
    flexShrink: 0,
  },
  dropdownOptionTextSelected: {
    fontWeight: '600',
    color: '#1d4ed8',
  },
  storageControl: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  storageControlDark: {
    borderColor: '#374151',
    backgroundColor: '#1f2937',
  },
  storageInputGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
  },
  storageInput: {
    flex: 1,
    minWidth: 0,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 10,
    color: '#111827',
  },
  storageInputDark: {
    color: '#f9fafb',
  },
  storageSuffix: {
    color: '#6b7280',
    flexShrink: 0,
    paddingRight: 6,
  },
  storageApplyDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: '#d1d5db',
    flexShrink: 0,
  },
  storageApplyDividerDark: {
    backgroundColor: '#374151',
  },
  storageApplyButton: {
    flexShrink: 0,
    width: 44,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storageApplyButtonDisabled: {
    opacity: 0.45,
  },
  storageApplyButtonText: {
    color: '#111827',
    fontWeight: '600',
  },
  storageApplyButtonTextSaved: {
    color: '#059669',
  },
});
