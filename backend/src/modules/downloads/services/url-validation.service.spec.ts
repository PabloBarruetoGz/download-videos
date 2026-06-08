import { BadRequestException } from '@nestjs/common';
import { UrlValidationService } from './url-validation.service';

describe('UrlValidationService', () => {
  const service = new UrlValidationService();

  it('accepts supported platforms', () => {
    expect(service.assertSupportedUrl('https://www.youtube.com/watch?v=abc')).toContain('youtube');
    expect(service.assertSupportedUrl('https://www.tiktok.com/@user/video/123')).toContain('tiktok');
    expect(service.assertSupportedUrl('https://www.instagram.com/reel/abc/')).toContain('instagram');
    expect(service.assertSupportedUrl('https://fb.watch/abc')).toContain('fb.watch');
  });

  it('rejects unsupported hosts', () => {
    expect(() => service.assertSupportedUrl('https://example.com')).toThrow(BadRequestException);
  });

  it('rejects invalid urls', () => {
    expect(() => service.assertSupportedUrl('not-a-url')).toThrow(BadRequestException);
  });
});
