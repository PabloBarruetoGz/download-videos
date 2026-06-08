import { useMemo, useState } from 'react';
import { buildDownloadUrl } from '@/services/downloadsApi';
import { detectPlatform } from '@/utils/platform';

type DownloadStatus = 'idle' | 'preparing' | 'started' | 'error';

export function useDownloader() {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<DownloadStatus>('idle');

  const platform = useMemo(() => detectPlatform(url), [url]);

  function submitDownload() {
    setStatus('preparing');

    try {
      const parsedUrl = new URL(url.trim());
      if (!platform) {
        throw new Error('Unsupported platform');
      }

      window.location.href = buildDownloadUrl(parsedUrl.toString());
      setStatus('started');
    } catch {
      setStatus('error');
    }
  }

  return {
    platform,
    status,
    submitDownload,
    url,
    setUrl,
  };
}
