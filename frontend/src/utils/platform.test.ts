import { describe, expect, it } from 'vitest';
import { detectPlatform } from './platform';

describe('detectPlatform', () => {
  it('detects supported platforms from public URLs', () => {
    expect(detectPlatform('https://www.youtube.com/watch?v=abc')).toBe('youtube');
    expect(detectPlatform('https://youtu.be/abc')).toBe('youtube');
    expect(detectPlatform('https://www.tiktok.com/@user/video/123')).toBe('tiktok');
    expect(detectPlatform('https://www.instagram.com/reel/abc/')).toBe('instagram');
    expect(detectPlatform('https://fb.watch/abc')).toBe('facebook');
  });

  it('returns null for invalid or unsupported URLs', () => {
    expect(detectPlatform('not-a-url')).toBeNull();
    expect(detectPlatform('https://example.com')).toBeNull();
  });
});
