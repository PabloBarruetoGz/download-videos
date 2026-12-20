import { BadRequestException, Injectable } from '@nestjs/common';

const supportedHosts = [
  'instagram.com', 'instagr.am', 'tiktok.com', 'facebook.com', 'fb.watch',
  'youtube.com', 'youtu.be', 'youtube-nocookie.com',
];

@Injectable()
export class UrlValidationService {
  assertSupportedUrl(rawUrl: string): string {
    let url: URL;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new BadRequestException('URL inválida.');
    }
    const host = url.hostname.toLowerCase();
    if (
      !['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port ||
      !supportedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
    ) {
      throw new BadRequestException('Solo se aceptan enlaces públicos de Instagram, TikTok, Facebook o YouTube.');
    }
    return url.toString();
  }
}
