import { Directory, File, Paths } from 'expo-file-system';
import { requireOptionalNativeModule } from 'expo';
import * as Sharing from 'expo-sharing';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { trackActivity } from '@/observability/activity';
import { reportError } from '@/observability/telemetry';
import type { PlatformId } from '@/constants/design';
import { detectPlatform, extractDisplayLabel } from '@/utils/url';
import { legacyFilename, recoverHistory, type StoredDownload } from '@/utils/download-history';

export interface DownloadRecord {
  id: string;
  url: string;
  platform: PlatformId;
  title: string;
  filename: string;
  fileUri: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ActiveDownload {
  url: string;
  platform: PlatformId;
  progress: number | null;
  bytesWritten: number;
  totalBytes: number;
}

export interface DownloadResult {
  ok: boolean;
  record?: DownloadRecord;
  error?: string;
  cancelled?: boolean;
}

interface AppContextValue {
  downloads: DownloadRecord[];
  activeDownload: ActiveDownload | null;
  startDownload: (rawUrl: string) => Promise<DownloadResult>;
  cancelDownload: () => void;
  shareVideo: (record: DownloadRecord) => Promise<void>;
  previewVideo: (record: DownloadRecord) => Promise<void>;
  deleteDownload: (id: string) => Promise<void>;
  clearAllDownloads: () => Promise<void>;
  totalStorageBytes: number;
}

const AppContext = createContext<AppContextValue | null>(null);
const isNativeFs = Platform.OS !== 'web';
const historyFile = isNativeFs ? new File(Paths.document, 'gatovideos-history.json') : null;
const downloadsDir = isNativeFs ? new Directory(Paths.document, 'downloads') : null;
const downloader = requireOptionalNativeModule<{
  download(url: string): Promise<string>;
  cancel(): Promise<void>;
}>('GatoVideosDownloader');

const historyBackup = isNativeFs ? new File(Paths.document, 'gatovideos-history-backup.json') : null;
const historyTemp = isNativeFs ? new File(Paths.document, 'gatovideos-history-tmp.json') : null;
const historyCorrupt = isNativeFs ? new File(Paths.document, 'gatovideos-history-unreadable.json') : null;

class HistoryFormatError extends Error {}

function readHistoryFile(file: File | null): unknown[] {
  if (!file?.exists) return [];
  const text = file.textSync();
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new HistoryFormatError('Historial inválido.'); }
  if (!Array.isArray(parsed)) throw new HistoryFormatError('Historial inválido.');
  return parsed;
}

function persistHistory(records: StoredDownload[], retained: unknown[]) {
  if (!historyFile || !historyBackup || !historyTemp) return;
  const serialized = records.map(({ id, url, platform, title, filename, sizeBytes, createdAt }) =>
    ({ id, url, platform, title, filename, sizeBytes, createdAt }));
  // Write the replacement first. Keep the last readable history as a backup.
  historyTemp.writeSync(JSON.stringify([...serialized, ...retained]));
  if (historyFile.exists) {
    let readable = false;
    try { readHistoryFile(historyFile); readable = true; }
    catch (error) {
      if (!(error instanceof HistoryFormatError)) throw error;
      if (historyCorrupt && !historyCorrupt.exists) historyFile.copySync(historyCorrupt);
    }
    if (readable) historyFile.copySync(historyBackup, { overwrite: true });
  }
  historyTemp.moveSync(historyFile, { overwrite: true });
}

function loadHistory(): { records: DownloadRecord[]; retained: unknown[] } {
  if (!downloadsDir) return { records: [], retained: [] };
  function readAvailable(file: File | null): unknown[] {
    try { return readHistoryFile(file); }
    catch (error) {
      if (error instanceof HistoryFormatError) return [];
      throw error;
    }
  }
  const primary = readAvailable(historyFile);
  const backup = readAvailable(historyBackup);
  const files = downloadsDir.exists ? downloadsDir.list().filter((entry): entry is File => entry instanceof File)
    .map(file => ({ name: file.name, size: file.size ?? 0, modified: file.modificationTime ?? undefined })) : [];
  const metadata = [...primary, ...backup];
  const recovered = recoverHistory(metadata, files);
  const present = new Set(recovered.map(item => item.filename));
  // Keep metadata for files that may be temporarily unavailable.
  const retained = metadata.filter(item => {
    if (!item || typeof item !== 'object') return false;
    const name = legacyFilename(item as Record<string, unknown>);
    return !!name && !present.has(name);
  });
  const records = recovered.map(item => ({ ...item, fileUri: new File(downloadsDir, item.filename).uri }));
  return { records, retained };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [activeDownload, setActiveDownload] = useState<ActiveDownload | null>(null);
  const inFlight = useRef(false);
  const cancelled = useRef(false);
  const recordsRef = useRef<DownloadRecord[]>([]);
  const retainedRef = useRef<unknown[]>([]);
  const storageReady = useRef(false);

  const commit = useCallback((next: DownloadRecord[]) => {
    recordsRef.current = next;
    setDownloads(next);
    try { persistHistory(next, retainedRef.current); }
    catch (error) { reportError('history_write', error); console.warn('No se pudo guardar el historial.'); }
  }, []);

  useEffect(() => {
    if (storageReady.current) return;
    let mounted = true;
    void Promise.resolve().then(() => {
      if (!mounted || storageReady.current) return;
      try {
        const { records, retained } = loadHistory();
        retainedRef.current = retained;
        storageReady.current = true;
        commit(records);
      } catch (error) {
        reportError('history_read', error);
        console.warn('No se pudo recuperar el historial.');
      }
    });
    return () => { mounted = false; };
  }, [commit]);

  const shareVideo = useCallback(async (record: DownloadRecord) => {
    if (!(await Sharing.isAvailableAsync())) {
      throw new Error('Compartir no está disponible en este dispositivo.');
    }
    await Sharing.shareAsync(record.fileUri, {
      mimeType: 'video/mp4',
      UTI: 'public.mpeg-4',
      dialogTitle: record.title,
    });
  }, []);

  const previewVideo = useCallback(
    async (record: DownloadRecord) => {
      if (!isNativeFs) {
        await shareVideo(record);
        return;
      }
      const file = new File(record.fileUri);
      if (!file.exists) {
        throw new Error('El archivo ya no existe en el dispositivo.');
      }
      try {
        const canPreview = await File.canPreview(file);
        if (canPreview) {
          await File.preview(file, { title: record.title, mimeType: 'video/mp4' });
          return;
        }
      } catch {
        // Fallback to native share sheet if preview is unavailable.
      }
      await shareVideo(record);
    },
    [shareVideo],
  );

  const cancelDownload = useCallback(() => {
    if (!inFlight.current) return;
    cancelled.current = true;
    void downloader?.cancel();
  }, []);

  const startDownload = useCallback(async (rawUrl: string): Promise<DownloadResult> => {
    if (inFlight.current) return { ok: false, error: 'Ya hay una descarga en curso.' };
    if (!storageReady.current) return { ok: false, error: 'No se pudo abrir la biblioteca local. Reinicia la app e intenta nuevamente.' };
    const trimmed = rawUrl.trim();
    const platform = detectPlatform(trimmed);
    if (!platform || !trimmed.toLowerCase().startsWith('https://')) {
      return { ok: false, error: 'Ingresa un enlace HTTPS válido de YouTube, TikTok, Instagram, Facebook, LinkedIn o Vimeo.' };
    }
    if (!downloader || !downloadsDir) {
      return { ok: false, error: 'La descarga local no está disponible en este dispositivo.' };
    }
    const started = Date.now();
    trackActivity('download.start', platform);
    inFlight.current = true;
    cancelled.current = false;
    setActiveDownload({ url: trimmed, platform, progress: null, bytesWritten: 0, totalBytes: -1 });
    let temporary: File | null = null;
    try {
      const uri = await downloader.download(trimmed);
      temporary = new File(uri);
      if (cancelled.current) {
        trackActivity('download.cancelled', platform, Date.now() - started);
        return { ok: false, cancelled: true, error: 'Descarga cancelada.' };
      }
      downloadsDir.create({ intermediates: true, idempotent: true });
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const filename = `gatovideo-${platform}-${id}.mp4`;
      const target = new File(downloadsDir, filename);
      await temporary.move(target);
      temporary = null;
      const record: DownloadRecord = {
        id, url: trimmed, platform, title: extractDisplayLabel(trimmed), filename,
        fileUri: target.uri, sizeBytes: typeof target.size === 'number' ? target.size : 0,
        createdAt: new Date().toISOString(),
      };
      commit([record, ...recordsRef.current]);
      trackActivity('download.success', platform, Date.now() - started);
      return { ok: true, record };
    } catch (err) {
      if (cancelled.current) {
        trackActivity('download.cancelled', platform, Date.now() - started);
        return { ok: false, cancelled: true, error: 'Descarga cancelada.' };
      }
      trackActivity('download.failure', platform, Date.now() - started);
      reportError('download', err);
      const message = err instanceof Error ? err.message : '';
      return { ok: false, error: message || 'No se pudo obtener un video público compatible de este enlace.' };
    } finally {
      if (temporary) {
        try { if (temporary.exists) temporary.delete(); } catch (error) { reportError('delete', error); }
      }
      inFlight.current = false;
      setActiveDownload(null);
    }
  }, [commit]);

  const deleteDownload = useCallback(async (id: string) => {
    const target = recordsRef.current.find(item => item.id === id);
    if (!target) return;
    if (isNativeFs) {
      const file = new File(target.fileUri);
      if (file.exists) file.delete();
    }
    commit(recordsRef.current.filter(item => item.id !== id));
  }, [commit]);

  const clearAllDownloads = useCallback(async () => {
    for (const item of [...recordsRef.current]) {
      await deleteDownload(item.id);
    }
    retainedRef.current = [];
    commit([]);
  }, [commit, deleteDownload]);

  const totalStorageBytes = useMemo(
    () => downloads.reduce((sum, item) => sum + (item.sizeBytes || 0), 0), [downloads],
  );
  const value = useMemo<AppContextValue>(() => ({
    downloads, activeDownload, startDownload, cancelDownload, shareVideo, previewVideo,
    deleteDownload, clearAllDownloads, totalStorageBytes,
  }), [downloads, activeDownload, startDownload, cancelDownload, shareVideo, previewVideo,
    deleteDownload, clearAllDownloads, totalStorageBytes]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
