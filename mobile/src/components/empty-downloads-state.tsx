import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppColors } from '@/hooks/use-app-colors';

const EMPTY_CAT_IMAGE = require('@/assets/images/empty-cat-box.png');

interface EmptyDownloadsStateProps {
  title?: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyDownloadsState({
  title = 'Aún no hay descargas',
  subtitle = 'Tus videos descargados aparecerán aquí',
  actionLabel,
  onAction,
  compact = false,
}: EmptyDownloadsStateProps) {
  const { colors } = useAppColors();

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Image
        source={EMPTY_CAT_IMAGE}
        style={compact ? styles.imageCompact : styles.image}
        contentFit="contain"
        accessibilityLabel="Ilustración de un gato en una caja viendo un video"
      />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            },
          ]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  compact: {
    paddingVertical: 8,
  },
  image: {
    width: 142,
    height: 142,
    marginBottom: 12,
  },
  imageCompact: {
    width: 128,
    height: 128,
    marginBottom: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  actionButton: {
    marginTop: 18,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '600',
  },
});
