import { useColorScheme } from 'react-native';

import { AppPalette, type AppColors } from '@/constants/design';

export function useAppColors(): { colors: AppColors; isDark: boolean } {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return {
    colors: isDark ? AppPalette.dark : AppPalette.light,
    isDark,
  };
}
