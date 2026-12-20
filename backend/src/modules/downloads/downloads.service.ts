import { Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rename, rm, stat, statfs } from 'node:fs/promises';
import { join } from 'node:path';
import { Diagnostics, errorDetails } from '../../observability/diagnostics';
import { UrlValidationService } from './services/url-validation.service';
import { YtDlpService } from './services/yt-dlp.service';

@Injectable()
export class DownloadsService {
  private active = 0;

  constructor(
    private readonly urls: UrlValidationService,
    private readonly ytDlp: YtDlpService,
    private readonly config: ConfigService,
    @Optional() private readonly diagnostics?: Diagnostics,
  ) {}

  async saveDownload(rawUrl: string, signal: AbortSignal): Promise<{ filename: string; path: string }> {
    const started = performance.now();
    const url = this.urls.assertSupportedUrl(rawUrl);
    if (this.active >= this.config.getOrThrow<number>('downloader.maxConcurrent')) {
      this.diagnostics?.emit('warn', 'download.capacity_rejected', { active: this.active });
      throw new ServiceUnavailableException('Se alcanzó el límite de descargas simultáneas.');
    }
    this.active++;
    let temporary: string | undefined;
    let stage = 'storage_prepare';
    const hostname = new URL(url).hostname.toLowerCase();
    const platform = ['youtube.com', 'youtu.be', 'youtube-nocookie.com', 'tiktok.com', 'instagram.com',
      'instagr.am', 'facebook.com', 'fb.watch'].find(host => hostname === host || hostname.endsWith('.' + host)) ?? 'unknown';
    try {
      const root = this.config.getOrThrow<string>('downloader.storagePath');
      const tempRoot = join(root, 'tmp');
      const finalRoot = join(root, 'videos');
      await Promise.all([mkdir(tempRoot, { recursive: true }), mkdir(finalRoot, { recursive: true })]);
      const disk = await statfs(root);
      if (disk.bavail * disk.bsize < this.config.getOrThrow<number>('downloader.minFreeBytes')) {
        this.diagnostics?.emit('error', 'download.disk_low', { availableBytes: disk.bavail * disk.bsize });
        throw new ServiceUnavailableException('Espacio disponible insuficiente.');
      }
      temporary = await mkdtemp(join(tempRoot, 'download-'));
      stage = 'extract';
      await this.ytDlp.download(url, join(temporary, 'video.%(ext)s'), signal);
      stage = 'validate';
      const source = join(temporary, 'video.mp4');
      const file = await stat(source);
      if (!file.isFile() || file.size === 0 || file.size > this.config.getOrThrow<number>('downloader.maxBytes')) {
        throw new ServiceUnavailableException('El archivo generado no cumple los límites permitidos.');
      }
      // A unique directory reserves the destination atomically and prevents overwrites.
      const id = randomUUID();
      const destination = await mkdtemp(join(finalRoot, `${id}-`));
      const filename = `video-${id}.mp4`;
      const path = join(destination, filename);
      stage = 'persist';
      await rename(source, path);
      this.diagnostics?.emit('info', 'download.saved', {
        platform, bytes: file.size, durationMs: Math.round(performance.now() - started), active: this.active,
      });
      return { filename, path };
    } catch (error) {
      this.diagnostics?.emit(signal.aborted ? 'info' : 'error', 'download.failed', {
        ...errorDetails(error), stage, platform, cancelled: signal.aborted, durationMs: Math.round(performance.now() - started),
      });
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('No se pudo guardar el video.');
    } finally {
      if (temporary) await rm(temporary, { recursive: true, force: true }).catch(error => {
        this.diagnostics?.emit('warn', 'download.cleanup_failed', errorDetails(error));
      });
      this.active--;
    }
  }
}
