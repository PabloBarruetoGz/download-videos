import { Injectable } from '@nestjs/common';
import { Readable } from 'node:stream';
import { UrlValidationService } from './services/url-validation.service';
import { YtDlpService } from './services/yt-dlp.service';

type DownloadStream = {
  filename: string;
  stream: Readable;
};

@Injectable()
export class DownloadsService {
  constructor(
    private readonly urlValidationService: UrlValidationService,
    private readonly ytDlpService: YtDlpService,
  ) {}

  async createDownloadStream(rawUrl: string): Promise<DownloadStream> {
    const url = this.urlValidationService.assertSupportedUrl(rawUrl);
    const stream = await this.ytDlpService.createMp4Stream(url);

    return {
      filename: `video-${Date.now()}.mp4`,
      stream,
    };
  }
}
