import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppColors } from '@/hooks/use-app-colors';

const GATO_LOGO = require('@/assets/images/icon.png');

export function BrandHeader() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppColors();

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: Math.max(insets.top, 12),
          backgroundColor: colors.surface,
          borderBottomColor: colors.hairline,
        },
      ]}
    >
      <View style={styles.inner}>
        <Image
          source={GATO_LOGO}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Logo de GatoVideos"
        />
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          GatoVideos
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inner: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  logo: {
    width: 34,
    height: 34,
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
