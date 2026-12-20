import type { PlatformId } from '../constants/design';

export interface StoredDownload {
  id: string;
  url: string;
  platform: PlatformId;
  title: string;
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

export interface VideoFileInfo {
  name: string;
  size: number;
  modified?: number;
}

const platforms: PlatformId[] = ['youtube', 'tiktok', 'instagram', 'facebook', 'linkedin', 'vimeo'];

function safeFilename(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_.-]+\.mp4$/i.test(value) &&
    !value.includes('..') && value.length < 240;
}

export function legacyFilename(value: Record<string, unknown>): string | null {
  if (safeFilename(value.filename)) return value.filename;
  if (typeof value.fileUri !== 'string') return null;
  try {
    const name = decodeURIComponent(value.fileUri.split('/').pop() || '');
    return safeFilename(name) ? name : null;
  } catch { return null; }
}

// Only files created by GatoVideos are recovered without a history entry.
export function recoverHistory(metadata: unknown[], files: VideoFileInfo[]): StoredDownload[] {
  const available = new Map(files.filter(f => safeFilename(f.name)).map(f => [f.name, f]));
  const recovered = new Map<string, StoredDownload>();
  for (const raw of metadata) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const filename = legacyFilename(item);
    const file = filename && available.get(filename);
    if (!filename || !file || recovered.has(filename) || !platforms.includes(item.platform as PlatformId)) continue;
    recovered.set(filename, {
      id: typeof item.id === 'string' && item.id ? item.id : filename,
      url: typeof item.url === 'string' ? item.url : '',
      platform: item.platform as PlatformId,
      title: typeof item.title === 'string' && item.title ? item.title : filename,
      filename,
      sizeBytes: file.size || (typeof item.sizeBytes === 'number' ? item.sizeBytes : 0),
      createdAt: typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt))
        ? item.createdAt : fileDate(file),
    });
  }
  for (const file of available.values()) {
    if (recovered.has(file.name)) continue;
    const match = /^gatovideo-(youtube|tiktok|instagram|facebook|linkedin|vimeo)-(\d{13})(?:-[a-z0-9]+)?\.mp4$/i.exec(file.name);
    if (!match) continue;
    const platform = match[1].toLowerCase() as PlatformId;
    recovered.set(file.name, {
      id: file.name, url: '', platform, title: 'Video de ' + platform,
      filename: file.name, sizeBytes: file.size,
      createdAt: fileDate(file, Number(match[2])),
    });
  }
  return [...recovered.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function fileDate(file: VideoFileInfo, timestamp?: number): string {
  const time = timestamp ?? file.modified ?? 0;
  return new Date(Number.isFinite(time) && Math.abs(time) < 8640000000000000 ? time : 0).toISOString();
}
