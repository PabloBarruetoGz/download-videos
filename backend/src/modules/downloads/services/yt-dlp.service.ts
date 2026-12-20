import { Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Diagnostics, errorDetails } from '../../../observability/diagnostics';
import { spawn } from 'node:child_process';

@Injectable()
export class YtDlpService {

  constructor(private readonly config: ConfigService, @Optional() private readonly diagnostics?: Diagnostics) {}

  download(url: string, outputTemplate: string, signal: AbortSignal): Promise<void> {
    const binary = this.config.getOrThrow<string>('downloader.binaryPath');
    const maxBytes = this.config.getOrThrow<number>('downloader.maxBytes');
    const timeoutMs = this.config.getOrThrow<number>('downloader.timeoutMs');
    return new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--ignore-config', '--no-playlist', '--no-progress', '--no-warnings',
        '--no-overwrites', '--max-filesize', String(maxBytes),
        '--js-runtimes', 'node',
        '-f', 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]',
        '--merge-output-format', 'mp4', '--remux-video', 'mp4',
        '-o', outputTemplate, '--', url,
      ], { stdio: ['ignore', 'ignore', 'pipe'] });
      let aborted = false;
      let timedOut = false;
      let stderr = '';
      let killTimer: NodeJS.Timeout | undefined;
      const stop = () => {
        aborted = true;
        child.kill('SIGTERM');
        killTimer ??= setTimeout(() => child.kill('SIGKILL'), 3000);
      };
      const timer = setTimeout(() => { timedOut = true; stop(); }, timeoutMs);
      signal.addEventListener('abort', stop, { once: true });
      if (signal.aborted) stop();
      // Keep a bounded tail for classification only. Never send raw extractor output.
      child.stderr.on('data', (chunk: Buffer) => { stderr = (stderr + chunk.toString()).slice(-16384); });
      const cleanup = () => {
        clearTimeout(timer);
        if (killTimer) clearTimeout(killTimer);
        signal.removeEventListener('abort', stop);
      };
      child.once('error', (error) => {
        cleanup();
        this.diagnostics?.emit('error', 'extractor.spawn_failed', errorDetails(error));
        reject(new ServiceUnavailableException('El descargador no está disponible.'));
      });
      child.once('close', (code) => {
        cleanup();
        if (code === 0 && !aborted) resolve();
        else {
          const reason = timedOut ? 'timeout' : aborted ? 'cancelled' :
            /sign in|login|private|members.only|age.restrict/i.test(stderr) ? 'access_restricted' :
            /unsupported url|not supported/i.test(stderr) ? 'unsupported' :
            /timed out|connection|network|unable to download/i.test(stderr) ? 'network' :
            /ffmpeg|ffprobe/i.test(stderr) ? 'media_tools' : 'extractor_error';
          this.diagnostics?.emit(aborted && !timedOut ? 'info' : 'error', 'extractor.failed', {
            exitCode: code ?? -1, reason,
          });
          reject(new ServiceUnavailableException(
            aborted ? 'Descarga cancelada o tiempo agotado.' : 'No se pudo descargar este video en MP4.',
          ));
        }
      });
    });
  }
}
