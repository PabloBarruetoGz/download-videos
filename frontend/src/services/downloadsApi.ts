import { env } from '@/config/env';

export function buildDownloadUrl(videoUrl: string): string {
  const params = new URLSearchParams({ url: videoUrl });
  return `${env.apiBaseUrl}/api/download?${params.toString()}`;
}
