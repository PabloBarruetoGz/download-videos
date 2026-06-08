import { Module } from '@nestjs/common';
import { DownloadsController } from './downloads.controller';
import { DownloadsService } from './downloads.service';
import { UrlValidationService } from './services/url-validation.service';
import { YtDlpService } from './services/yt-dlp.service';

@Module({
  controllers: [DownloadsController],
  providers: [DownloadsService, UrlValidationService, YtDlpService],
})
export class DownloadsModule {}
