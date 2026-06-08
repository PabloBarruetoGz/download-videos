import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { DownloadQueryDto } from './dto/download-query.dto';
import { DownloadsService } from './downloads.service';

@ApiTags('downloads')
@Controller('download')
export class DownloadsController {
  constructor(private readonly downloadsService: DownloadsService) {}

  @Get()
  @ApiOkResponse({ description: 'Video stream en formato MP4.' })
  @ApiBadRequestResponse({ description: 'URL invalida o plataforma no soportada.' })
  async download(@Query() query: DownloadQueryDto, @Res() response: Response) {
    const download = await this.downloadsService.createDownloadStream(query.url);

    response.setHeader('Content-Disposition', `attachment; filename="${download.filename}"`);
    response.setHeader('Content-Type', 'video/mp4');

    download.stream.on('error', () => {
      if (!response.headersSent) {
        response.status(500);
      }
      response.end();
    });

    download.stream.pipe(response);
  }
}
