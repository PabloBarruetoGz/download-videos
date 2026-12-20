import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { PLATFORM_MAP } from '@/constants/design';
import type { DownloadRecord } from '@/context/app-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { formatBytes, formatRelativeDate } from '@/utils/url';

interface DownloadItemRowProps {
  item: DownloadRecord;
  onPreview: (item: DownloadRecord) => void;
  onShare: (item: DownloadRecord) => void;
  onDelete?: (item: DownloadRecord) => void;
  showDivider?: boolean;
}

export function DownloadItemRow({
  item,
  onPreview,
  onShare,
  onDelete,
  showDivider = false,
}: DownloadItemRowProps) {
  const { colors, isDark } = useAppColors();
  const platform = PLATFORM_MAP[item.platform];

  return (
    <View
      style={[
        styles.row,
        showDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
      ]}
    >
      <Pressable
        onPress={() => onPreview(item)}
        accessibilityRole="button"
        accessibilityLabel={`Ver video ${item.title}`}
        style={({ pressed }) => [styles.mainArea, { opacity: pressed ? 0.72 : 1 }]}
      >
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isDark ? colors.surfaceMuted : platform.softBg,
              borderColor: colors.border,
            },
          ]}
        >
          <Image source={platform.icon} style={styles.badgeIcon} contentFit="contain" />
        </View>
        <View style={styles.meta}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {platform.name} • {formatBytes(item.sizeBytes)} • {formatRelativeDate(item.createdAt)}
          </Text>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          onPress={() => onPreview(item)}
          accessibilityRole="button"
          accessibilityLabel="Reproducir video"
          hitSlop={6}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfaceHover : colors.primarySoft,
            },
          ]}
        >
          <AppIcon name="play" size={16} color={colors.primary} weight="semibold" />
        </Pressable>

        <Pressable
          onPress={() => onShare(item)}
          accessibilityRole="button"
          accessibilityLabel="Compartir o guardar video"
          hitSlop={6}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfaceHover : colors.surfaceMuted,
            },
          ]}
        >
          <AppIcon name="share" size={16} color={colors.text} weight="medium" />
        </Pressable>

        {onDelete ? (
          <Pressable
            onPress={() => onDelete(item)}
            accessibilityRole="button"
            accessibilityLabel="Eliminar video"
            hitSlop={6}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? colors.dangerBorder : colors.dangerBg,
              },
            ]}
          >
            <AppIcon name="delete" size={15} color={colors.dangerText} weight="medium" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  mainArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badgeIcon: {
    width: 24,
    height: 24,
  },
  meta: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12.5,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
