import type { Platform } from '@/types/platform';

export const platformLabels: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  youtube: 'YouTube',
};

export const platformBadges: Record<Platform, string> = {
  instagram: 'IG',
  tiktok: 'TikTok',
  facebook: 'FB',
  youtube: 'YT',
};

export function detectPlatform(value: string): Platform | null {
  try {
    const host = new URL(value).hostname.replace(/^www\.|^m\./, '');
    if (host.includes('instagram') || host === 'instagr.am') return 'instagram';
    if (host.includes('tiktok')) return 'tiktok';
    if (host.includes('facebook') || host === 'fb.watch') return 'facebook';
    if (host.includes('youtube') || host === 'youtu.be') return 'youtube';
    return null;
  } catch {
    return null;
  }
}
