import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Readable } from 'node:stream';

@Injectable()
export class YtDlpService {
  private readonly logger = new Logger(YtDlpService.name);
  private readonly binaryPath: string;
  private readonly downloadUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.binaryPath = resolve(this.configService.get<string>('downloader.binaryPath')!);
    this.downloadUrl = this.configService.get<string>('downloader.downloadUrl')!;
  }

  async createMp4Stream(url: string): Promise<Readable> {
    await this.ensureBinary();

    const process = spawn(this.binaryPath, [
      url,
      '-o',
      '-',
      '-f',
      'best[ext=mp4]/best',
      '--no-warnings',
      '--no-check-certificates',
      '--referer',
      'https://www.instagram.com/',
    ]);

    process.stderr.on('data', (chunk: Buffer) => {
      this.logger.warn(chunk.toString().trim());
    });

    process.on('error', (error) => {
      this.logger.error(error.message, error.stack);
    });

    return process.stdout;
  }

  private async ensureBinary(): Promise<void> {
    if (existsSync(this.binaryPath) && !this.isPythonShim(this.binaryPath)) {
      return;
    }

    mkdirSync(dirname(this.binaryPath), { recursive: true });
    this.logger.log('Downloading yt-dlp binary');

    const response = await fetch(this.downloadUrl);
    if (!response.ok) {
      throw new ServiceUnavailableException(`No se pudo descargar yt-dlp (${response.status})`);
    }

    writeFileSync(this.binaryPath, Buffer.from(await response.arrayBuffer()), { mode: 0o755 });
  }

  private isPythonShim(path: string): boolean {
    try {
      return readFileSync(path, 'utf8').slice(0, 80).includes('/usr/bin/env python');
    } catch {
      return false;
    }
  }
}
