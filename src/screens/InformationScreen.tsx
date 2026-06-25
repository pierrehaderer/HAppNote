import {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Labels, useTranslation} from '../i18n';
import {HEADER_BACK_ICON_DISPLAY_SIZE, headerIconStyle, useFontSize} from '../theme';
import {formatBuildDate, loadAppInformation, type AppInformation} from '../utils/appInfo';

const iconBack = require('../assets/images/icon-back.png');

type InformationScreenProps = {
  onBack: () => void;
};

export function InformationScreen({onBack}: InformationScreenProps) {
  const isDarkMode = useColorScheme() === 'dark';
  const {locale, t} = useTranslation();
  const {fs} = useFontSize();
  const [info, setInfo] = useState<AppInformation | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadInfo() {
      const loaded = await loadAppInformation();
      if (!cancelled) {
        setInfo(loaded);
      }
    }

    loadInfo();
    return () => {
      cancelled = true;
    };
  }, []);

  const formattedBuildDate = info
    ? formatBuildDate(info.buildDate, locale)
    : '—';

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && styles.containerDark]}
      edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, isDarkMode && styles.headerDark]}>
        <Text style={[styles.title, isDarkMode && styles.textDark, {fontSize: fs(24)}]}>
          {t(Labels.info.title)}
        </Text>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t(Labels.info.back)}>
          <Image
            source={iconBack}
            style={headerIconStyle(HEADER_BACK_ICON_DISPLAY_SIZE)}
          />
        </Pressable>
      </View>

      {info === null ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={isDarkMode ? '#f9fafb' : '#374151'}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.infoBlock}>
            <Text style={[styles.fieldLabel, isDarkMode && styles.labelDark, {fontSize: fs(14)}]}>
              {t(Labels.info.madeBy)}
            </Text>
            <Text style={[styles.fieldValue, isDarkMode && styles.textDark, {fontSize: fs(17)}]}>
              {info.author}
            </Text>
          </View>

          <View style={styles.infoBlock}>
            <Text style={[styles.fieldLabel, isDarkMode && styles.labelDark, {fontSize: fs(14)}]}>
              {t(Labels.info.version)}
            </Text>
            <Text style={[styles.fieldValue, isDarkMode && styles.textDark, {fontSize: fs(17)}]}>
              {info.version}
            </Text>
          </View>

          <View style={styles.infoBlock}>
            <Text style={[styles.fieldLabel, isDarkMode && styles.labelDark, {fontSize: fs(14)}]}>
              {t(Labels.info.lastModified)}
            </Text>
            <Text style={[styles.fieldValue, isDarkMode && styles.textDark, {fontSize: fs(17)}]}>
              {formattedBuildDate}
            </Text>
          </View>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 16,
  },
  infoBlock: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 6,
  },
  labelDark: {
    color: '#9ca3af',
  },
  fieldValue: {
    color: '#111827',
  },
  textDark: {
    color: '#f9fafb',
  },
});
