import { reportError } from '@/observability/telemetry';
import Constants from 'expo-constants';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '@/components/app-icon';
import { useApp } from '@/context/app-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { formatBytes } from '@/utils/url';

export default function SettingsScreen() {
  const { colors } = useAppColors();
  const { downloads, totalStorageBytes, clearAllDownloads } = useApp();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  function handleClearAll() {
    if (!downloads.length) return;
    Alert.alert('Limpiar descargas',
      `Se eliminarán ${downloads.length} videos (${formatBytes(totalStorageBytes)}) de este dispositivo.`,
      [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar todo', style: 'destructive',
        onPress: () => { void clearAllDownloads().catch(error => reportError('delete', error)); } }]);
  }
  return (
    <ScrollView style={[styles.flex, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={[styles.heading, { color: colors.text }]}>Ajustes</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Gestiona tus archivos en este dispositivo.</Text>
      </View>
        {/* Storage Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.hairline,
              shadowColor: colors.shadowColor,
            },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={styles.iconTitleRow}>
              <AppIcon name="folder" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Almacenamiento</Text>
            </View>
            <Text style={[styles.storageBadge, { color: colors.textSecondary }]}>
              {downloads.length === 0 ? '0 MB' : formatBytes(totalStorageBytes)}
            </Text>
          </View>

          <Text style={[styles.helperText, { color: colors.textSecondary }]}>
            {downloads.length === 0
              ? 'No hay archivos descargados ocupando espacio en este dispositivo.'
              : `Tienes ${downloads.length} ${downloads.length === 1 ? 'video guardado' : 'videos guardados'} en Mis Videos.`}
          </Text>

          <Pressable
            onPress={handleClearAll}
            disabled={downloads.length === 0}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.dangerButton,
              {
                backgroundColor:
                  downloads.length === 0
                    ? colors.surfaceMuted
                    : pressed
                      ? colors.dangerBorder
                      : colors.dangerBg,
                borderColor: downloads.length === 0 ? colors.border : colors.dangerBorder,
              },
            ]}
          >
            <AppIcon
              name="delete"
              size={16}
              color={downloads.length === 0 ? colors.textMuted : colors.dangerText}
            />
            <Text
              style={[
                styles.dangerButtonText,
                { color: downloads.length === 0 ? colors.textMuted : colors.dangerText },
              ]}
            >
              Limpiar historial y videos
            </Text>
          </Pressable>
        </View>

        {/* About Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.hairline,
              shadowColor: colors.shadowColor,
            },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>Acerca de GatoVideos</Text>
          <View style={styles.aboutRow}>
            <Text style={[styles.aboutKey, { color: colors.textSecondary }]}>Versión</Text>
            <Text style={[styles.aboutVal, { color: colors.text }]}>{appVersion}</Text>
          </View>
          <View
            style={[
              styles.aboutRow,
              { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline, paddingTop: 10 },
            ]}
          >
            <Text style={[styles.aboutKey, { color: colors.textSecondary }]}>Plataformas</Text>
            <Text style={[styles.aboutVal, { color: colors.text }]}>
              YouTube, TikTok, Instagram, Facebook, LinkedIn, Vimeo
            </Text>
          </View>
        </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
    gap: 16,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    gap: 4,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  refreshPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
  },
  refreshText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusHeadline: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  statusDetail: {
    fontSize: 12.5,
    marginTop: 2,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 15,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingLeft: 13,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  eyeButton: {
    padding: 6,
  },
  helperText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
  },
  saveButton: {
    height: 48,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  storageBadge: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  dangerButton: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  dangerButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  aboutKey: {
    fontSize: 14,
  },
  aboutVal: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});
