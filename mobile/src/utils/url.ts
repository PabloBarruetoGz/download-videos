import type { PlatformId } from '@/constants/design';

const PLATFORM_HOSTS: Record<PlatformId, string[]> = {
  youtube: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'],
  tiktok: ['tiktok.com'],
  instagram: ['instagram.com', 'instagr.am'],
  facebook: ['facebook.com', 'fb.watch'],
  linkedin: ['linkedin.com', 'lnkd.in'],
  vimeo: ['vimeo.com'],
};

const PRIVATE_LAN_PATTERNS = [
  /^localhost$/i,
  /^127\.0\.0\.1$/,
  /^192\.168\.\d{1,3}\.\d{1,3}$/,
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/,
  /^[a-z0-9-]+\.local$/i,
];

export function isPrivateLanHost(hostname: string): boolean {
  return PRIVATE_LAN_PATTERNS.some((pattern) => pattern.test(hostname));
}

export interface ParsedServerUrl {
  origin: string;
  isLocal: boolean;
}

export function parseServerUrl(raw: string): ParsedServerUrl | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      (parsed.pathname !== '/' && parsed.pathname !== '')
    ) {
      return null;
    }
    const localHost = isPrivateLanHost(parsed.hostname);
    if (parsed.protocol === 'https:') {
      return { origin: parsed.origin, isLocal: localHost };
    }
    if (parsed.protocol === 'http:' && localHost) {
      return { origin: parsed.origin, isLocal: true };
    }
    return null;
  } catch {
    return null;
  }
}

export function detectPlatform(raw: string): PlatformId | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }
    const host = url.hostname.toLowerCase();
    for (const [platform, hosts] of Object.entries(PLATFORM_HOSTS) as [PlatformId, string[]][]) {
      if (hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))) {
        return platform;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function isSupportedVideoUrl(raw: string): boolean {
  return detectPlatform(raw) !== null;
}

export function extractDisplayLabel(rawUrl: string): string {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '');
    const videoId = url.searchParams.get('v');
    if (videoId) return `${host} • ${videoId}`;
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length > 0) {
      const tail = segments.slice(-2).join('/');
      return `${host}/${tail.length > 26 ? `${tail.slice(0, 26)}…` : tail}`;
    }
    return host;
  } catch {
    return 'Video descargado';
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || unit === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`;
}

export function formatRelativeDate(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 45) return 'Hace un momento';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const date = new Date(timestamp);
  return date.toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
