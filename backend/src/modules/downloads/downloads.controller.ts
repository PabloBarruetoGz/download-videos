import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { DownloadQueryDto } from './dto/download-query.dto';
import { DownloadsService } from './downloads.service';

@ApiTags('downloads')
@Controller('download')
export class DownloadsController {
  constructor(private readonly downloads: DownloadsService) {}

  @Get()
  @ApiOkResponse({ description: 'Archivo MP4 guardado y enviado al cliente.' })
  @ApiBadRequestResponse({ description: 'URL inválida o plataforma no soportada.' })
  async download(@Query() query: DownloadQueryDto, @Res() response: Response) {
    const abort = new AbortController();
    const onClose = () => { if (!response.writableFinished) abort.abort(); };
    response.once('close', onClose);
    try {
      const file = await this.downloads.saveDownload(query.url, abort.signal);
      if (response.destroyed) return;
      response.type('video/mp4');
      response.attachment(file.filename);
      await pipeline(createReadStream(file.path), response);
    } finally {
      response.off('close', onClose);
    }
  }
}
