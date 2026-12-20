import { StyleSheet, Text, View } from 'react-native';
import { useAppColors } from '@/hooks/use-app-colors';

export function ServerStatusPill() {
  const { colors } = useAppColors();
  return (
    <View style={[styles.pill, { backgroundColor: colors.successBg }]}>
      <Text style={{ color: colors.successText }}>Descargas en este dispositivo</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
});
