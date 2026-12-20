import { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DownloadsService } from './downloads.service';
import { UrlValidationService } from './services/url-validation.service';
import { YtDlpService } from './services/yt-dlp.service';

describe('DownloadsService', () => {
  let root: string;
  beforeEach(async () => { root = await mkdtemp(join(tmpdir(), 'dv-test-')); });
  afterEach(async () => { await rm(root, { recursive: true, force: true }); });

  function service(download: (url: string, template: string, signal: AbortSignal) => Promise<void>) {
    const config = new ConfigService({
      downloader: { storagePath: root, maxConcurrent: 1, minFreeBytes: 0, maxBytes: 1024 },
    });
    return new DownloadsService(new UrlValidationService(), { download } as unknown as YtDlpService, config);
  }

  it('persists unique files and removes its temporary directories', async () => {
    const downloader = service(async (_url, template) => {
      await writeFile(template.replace('%(ext)s', 'mp4'), 'test video');
    });
    const signal = new AbortController().signal;
    const first = await downloader.saveDownload('https://youtu.be/example', signal);
    const second = await downloader.saveDownload('https://youtu.be/example', signal);
    expect(first.path).not.toBe(second.path);
    expect(await readFile(first.path, 'utf8')).toBe('test video');
    expect(await readdir(join(root, 'tmp'))).toEqual([]);
  });

  it('cleans temporary files after failure', async () => {
    const downloader = service(async () => { throw new Error('fixture failure'); });
    await expect(downloader.saveDownload('https://youtu.be/example', new AbortController().signal)).rejects.toThrow();
    expect(await readdir(join(root, 'tmp'))).toEqual([]);
  });

  it('limits concurrent downloads', async () => {
    let release!: () => void;
    let started!: () => void;
    const ready = new Promise<void>((resolve) => { started = resolve; });
    const hold = new Promise<void>((resolve) => { release = resolve; });
    const downloader = service(async (_url, template) => {
      started();
      await hold;
      await writeFile(template.replace('%(ext)s', 'mp4'), 'test');
    });
    const signal = new AbortController().signal;
    const first = downloader.saveDownload('https://youtu.be/example', signal);
    await ready;
    await expect(downloader.saveDownload('https://youtu.be/example', signal)).rejects.toThrow();
    release();
    await first;
  });
});
