import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { access, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  @ApiOkResponse({ description: 'Estado del servicio y almacenamiento.' })
  async getHealth() {
    try {
      const root = this.config.getOrThrow<string>('downloader.storagePath');
      await mkdir(root, { recursive: true });
      await access(root, constants.W_OK);
    } catch {
      throw new ServiceUnavailableException('Almacenamiento no disponible.');
    }
    return { status: 'ok', version: this.config.getOrThrow<string>('app.version') };
  }
}
