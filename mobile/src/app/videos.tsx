import { reportError } from '@/observability/telemetry';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DownloadItemRow } from '@/components/download-item-row';
import { EmptyDownloadsState } from '@/components/empty-downloads-state';
import { PLATFORMS, type PlatformId } from '@/constants/design';
import { type DownloadRecord, useApp } from '@/context/app-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { formatBytes } from '@/utils/url';

type FilterId = 'all' | PlatformId;

export default function VideosScreen() {
  const router = useRouter();
  const { colors } = useAppColors();
  const { downloads, totalStorageBytes, previewVideo, shareVideo, deleteDownload } = useApp();
  const [filter, setFilter] = useState<FilterId>('all');

  const filteredDownloads = useMemo(() => {
    if (filter === 'all') return downloads;
    return downloads.filter((item) => item.platform === filter);
  }, [downloads, filter]);

  const availablePlatforms = useMemo(() => {
    const present = new Set(downloads.map((d) => d.platform));
    return PLATFORMS.filter((p) => present.has(p.id));
  }, [downloads]);

  function handlePreview(item: DownloadRecord) {
    void previewVideo(item).catch(error => {
      reportError('preview', error);
      Alert.alert('Vista previa no disponible', 'Usa el botón de compartir para abrir o guardar el video.');
    });
  }

  function handleShare(item: DownloadRecord) {
    void shareVideo(item).catch(error => {
      reportError('share', error);
      Alert.alert('No se pudo compartir', 'El menú de compartir no está disponible en este momento.');
    });
  }

  function handleDelete(item: DownloadRecord) {
    Alert.alert(
      'Eliminar video',
      `¿Quieres eliminar "${item.title}" de este dispositivo?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void deleteDownload(item.id).catch(error => {
      reportError('delete', error);
              Alert.alert('No se pudo eliminar', 'El video se conserva en la biblioteca.');
            });
          },
        },
      ],
    );
  }

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.canvas }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.heading, { color: colors.text }]}>Mis Videos</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {downloads.length === 0
            ? 'Tu biblioteca local de videos descargados'
            : `${downloads.length} ${downloads.length === 1 ? 'video' : 'videos'} • ${formatBytes(totalStorageBytes)}`}
        </Text>
      </View>

      {availablePlatforms.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          <Pressable
            onPress={() => setFilter('all')}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === 'all' ? colors.primary : colors.surface,
                borderColor: filter === 'all' ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === 'all' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              Todos ({downloads.length})
            </Text>
          </Pressable>

          {availablePlatforms.map((platform) => {
            const count = downloads.filter((d) => d.platform === platform.id).length;
            const active = filter === platform.id;
            return (
              <Pressable
                key={platform.id}
                onPress={() => setFilter(platform.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {platform.name} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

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
        {filteredDownloads.length === 0 ? (
          <EmptyDownloadsState
            title={
              downloads.length === 0
                ? 'Aún no hay descargas'
                : 'Sin videos en esta categoría'
            }
            subtitle={
              downloads.length === 0
                ? 'Descarga tu primer video y aparecerá aquí listo para ver o compartir'
                : 'Prueba seleccionando otro filtro arriba'
            }
            actionLabel={downloads.length === 0 ? 'Descargar un video' : 'Mostrar todos'}
            onAction={() => {
              if (downloads.length === 0) {
                router.push('/');
              } else {
                setFilter('all');
              }
            }}
          />
        ) : (
          filteredDownloads.map((item, idx) => (
            <DownloadItemRow
              key={item.id}
              item={item}
              onPreview={handlePreview}
              onShare={handleShare}
              onDelete={handleDelete}
              showDivider={idx < filteredDownloads.length - 1}
            />
          ))
        )}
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
  filtersRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
