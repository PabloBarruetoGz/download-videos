import type { ImageProps } from 'expo-image';

export type PlatformId = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'linkedin' | 'vimeo';

export interface PlatformInfo {
  id: PlatformId;
  name: string;
  accent: string;
  softBg: string;
  icon: ImageProps['source'];
}

export const PLATFORMS: PlatformInfo[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    accent: '#FF0000',
    softBg: '#FEF2F2',
    icon: require('@/assets/images/platforms/youtube.png'),
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    accent: '#111827',
    softBg: '#F1F5F9',
    icon: require('@/assets/images/platforms/tiktok.png'),
  },
  {
    id: 'instagram',
    name: 'Instagram',
    accent: '#D6249F',
    softBg: '#FDF2F8',
    icon: require('@/assets/images/platforms/instagram.png'),
  },
  {
    id: 'facebook',
    name: 'Facebook',
    accent: '#1877F2',
    softBg: '#EFF6FF',
    icon: require('@/assets/images/platforms/facebook.png'),
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    accent: '#0A66C2',
    softBg: '#EFF6FF',
    icon: require('@/assets/images/platforms/linkedin.png'),
  },
  {
    id: 'vimeo',
    name: 'Vimeo',
    accent: '#1AB7EA',
    softBg: '#ECFEFF',
    icon: require('@/assets/images/platforms/vimeo.png'),
  },
];

export const PLATFORM_MAP: Record<PlatformId, PlatformInfo> = {
  youtube: PLATFORMS[0],
  tiktok: PLATFORMS[1],
  instagram: PLATFORMS[2],
  facebook: PLATFORMS[3],
  linkedin: PLATFORMS[4],
  vimeo: PLATFORMS[5],
};

export const AppPalette = {
  light: {
    canvas: '#F6F8FC',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F9',
    surfaceHover: '#E8EEF6',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    hairline: '#E8ECF3',
    text: '#162033',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    primary: '#2563EB',
    primaryPressed: '#1D4ED8',
    primarySoft: '#EFF6FF',
    primaryDisabled: '#93C5FD',
    iconMuted: '#8B97A8',
    tabInactive: '#8A94A6',
    successBg: '#ECFDF5',
    successBorder: '#BBF7D0',
    successDot: '#16A34A',
    successText: '#15803D',
    warningBg: '#FFFBEB',
    warningBorder: '#FDE68A',
    warningDot: '#D97706',
    warningText: '#B45309',
    dangerBg: '#FEF2F2',
    dangerBorder: '#FECACA',
    dangerDot: '#DC2626',
    dangerText: '#B91C1C',
    shadowColor: '#0F172A',
  },
  dark: {
    canvas: '#0B1120',
    surface: '#111827',
    surfaceMuted: '#1E293B',
    surfaceHover: '#283548',
    border: '#253045',
    borderStrong: '#334155',
    hairline: '#1E293B',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    primary: '#3B82F6',
    primaryPressed: '#2563EB',
    primarySoft: '#172554',
    primaryDisabled: '#1E3A8A',
    iconMuted: '#64748B',
    tabInactive: '#64748B',
    successBg: '#052E16',
    successBorder: '#166534',
    successDot: '#22C55E',
    successText: '#86EFAC',
    warningBg: '#451A03',
    warningBorder: '#92400E',
    warningDot: '#F59E0B',
    warningText: '#FCD34D',
    dangerBg: '#450A0A',
    dangerBorder: '#991B1B',
    dangerDot: '#EF4444',
    dangerText: '#FCA5A5',
    shadowColor: '#000000',
  },
} as const;

export type AppColors = (typeof AppPalette)['light'] | (typeof AppPalette)['dark'];
