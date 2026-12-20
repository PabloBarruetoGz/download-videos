import type { Platform } from '@/types/platform';

export const platformLabels: Record<Platform, string> = {
  instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube',
};
export const platformBadges: Record<Platform, string> = {
  instagram: 'IG', tiktok: 'TikTok', facebook: 'FB', youtube: 'YT',
};

export function detectPlatform(value: string): Platform | null {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    const matches = (domain: string) => host === domain || host.endsWith(`.${domain}`);
    if (matches('instagram.com') || matches('instagr.am')) return 'instagram';
    if (matches('tiktok.com')) return 'tiktok';
    if (matches('facebook.com') || matches('fb.watch')) return 'facebook';
    if (matches('youtube.com') || matches('youtu.be') || matches('youtube-nocookie.com')) return 'youtube';
    return null;
  } catch {
    return null;
  }
}
