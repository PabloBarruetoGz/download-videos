import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useState } from 'react';

import { AppIcon } from '@/components/app-icon';
import { DownloadItemRow } from '@/components/download-item-row';
import { EmptyDownloadsState } from '@/components/empty-downloads-state';
import { PLATFORMS } from '@/constants/design';
import { useApp, type DownloadRecord } from '@/context/app-context';
import { reportError } from '@/observability/telemetry';
import { useAppColors } from '@/hooks/use-app-colors';

export default function DownloadScreen() {
  const { colors } = useAppColors();
  const { startDownload, cancelDownload, activeDownload, downloads, previewVideo, shareVideo } = useApp();
  const [url, setUrl] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  async function paste() {
    const value = await Clipboard.getStringAsync();
    setUrl(value.trim());
    setFeedback(null);
  }
  async function download() {
    setFeedback(null);
    const result = await startDownload(url);
    if (result.ok) {
      setFeedback({ ok: true, text: 'Video guardado en Mis Videos.' });
      setUrl('');
    } else {
      setFeedback({ ok: false, text: result.error ?? 'No se pudo descargar el video.' });
    }
  }
  function preview(item: DownloadRecord) {
    void previewVideo(item).catch(error => { reportError('preview', error); setFeedback({ ok: false, text: 'No se pudo abrir el video.' }); });
  }
  function share(item: DownloadRecord) {
    void shareVideo(item).catch(error => { reportError('share', error); setFeedback({ ok: false, text: 'No se pudo compartir el video.' }); });
  }
  const busy = !!activeDownload;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={[styles.heading, { color: colors.text }]}>Descargar</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Pega el enlace de un video público.</Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
        <Text style={[styles.title, { color: colors.text }]}>Enlace del video</Text>
        <TextInput value={url} onChangeText={(value) => { setUrl(value); setFeedback(null); }}
          placeholder="https://..." placeholderTextColor={colors.textMuted} keyboardType="url"
          autoCapitalize="none" autoCorrect={false} editable={!busy}
          style={[styles.input, { color: colors.text, backgroundColor: colors.canvas, borderColor: colors.borderStrong }]} />
        <Pressable onPress={() => { void paste(); }} disabled={busy} accessibilityRole="button"
          style={[styles.secondary, { backgroundColor: colors.surfaceMuted }]}>
          <AppIcon name="paste" size={16} color={colors.text} />
          <Text style={{ color: colors.text, fontWeight: '600' }}>Pegar enlace</Text>
        </Pressable>
        <Pressable onPress={() => { if (busy) cancelDownload(); else void download(); }}
          accessibilityRole="button" style={[styles.primary, { backgroundColor: colors.primary }]}>
          {busy ? <ActivityIndicator color="#fff" /> : <AppIcon name="download-arrow" size={18} color="#fff" />}
          <Text style={styles.primaryText}>{busy ? 'Cancelar descarga' : 'Descargar video'}</Text>
        </Pressable>
        {feedback && <Text accessibilityLiveRegion="polite" style={{ color: feedback.ok ? colors.successText : colors.dangerText }}>{feedback.text}</Text>}
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          El procesamiento se realiza en el dispositivo. En Vimeo, el autor debe habilitar las descargas.
        </Text>
        <View style={styles.platforms}>
          {PLATFORMS.map((platform) => <Text key={platform.id} style={[styles.chip,
            { color: colors.textSecondary, backgroundColor: colors.surfaceMuted }]}>{platform.name}</Text>)}
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
        <Text style={[styles.title, { color: colors.text }]}>Videos recientes</Text>
        {downloads.length ? <>
          {downloads.slice(0, 3).map((item, index) => <DownloadItemRow key={item.id} item={item}
            onPreview={preview} onShare={share} showDivider={index < Math.min(downloads.length, 3) - 1} />)}
          <Pressable onPress={() => router.navigate('/videos')} accessibilityRole="button">
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Ver Mis Videos</Text>
          </Pressable>
        </> : <EmptyDownloadsState compact />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 28, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
  header: { gap: 4 },
  heading: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 15, lineHeight: 21 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 14 },
  title: { fontSize: 19, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  secondary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 11, borderRadius: 12 },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  platforms: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, fontSize: 12, fontWeight: '600' },
});
