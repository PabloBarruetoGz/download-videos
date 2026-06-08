import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUrl } from 'class-validator';

export class DownloadQueryDto {
  @ApiProperty({
    example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    description: 'URL publica de Instagram, TikTok, Facebook o YouTube.',
  })
  @IsUrl({ require_protocol: true })
  @IsNotEmpty()
  url!: string;
}
