import { BadRequestException, Injectable } from '@nestjs/common';

const supportedHosts = [
  'instagram.com',
  'instagr.am',
  'tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com',
  'facebook.com',
  'fb.watch',
  'youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
];

@Injectable()
export class UrlValidationService {
  assertSupportedUrl(rawUrl: string): string {
    let url: URL;

    try {
      url = new URL(rawUrl);
    } catch {
      throw new BadRequestException('URL invalida.');
    }

    const host = url.hostname.replace(/^www\.|^m\./, '');
    const isSupported = supportedHosts.some(
      (supportedHost) => host === supportedHost || host.endsWith(`.${supportedHost}`),
    );

    if (!isSupported) {
      throw new BadRequestException(
        'Solo se aceptan enlaces publicos de Instagram, TikTok, Facebook o YouTube.',
      );
    }

    return url.toString();
  }
}
