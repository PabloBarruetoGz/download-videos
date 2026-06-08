import { MacWindow } from '@/components/ui/MacWindow';
import { useDownloader } from '@/hooks/useDownloader';
import { DownloadForm } from '../components/DownloadForm';
import { DownloadStatus } from '../components/DownloadStatus';
import { PlatformPills } from '../components/PlatformPills';

export function DownloaderPage() {
  const downloader = useDownloader();

  return (
    <main className="shell">
      <MacWindow title="Video Downloader">
        <div className="intro">
          <p className="eyebrow">MP4 directo</p>
          <h1>Descarga videos publicos</h1>
          <p className="copy">Pega un enlace y guarda el video en tu Mac.</p>
        </div>

        <PlatformPills activePlatform={downloader.platform} />
        <DownloadForm
          onSubmit={downloader.submitDownload}
          onUrlChange={downloader.setUrl}
          platform={downloader.platform}
          url={downloader.url}
        />
        <DownloadStatus status={downloader.status} />
      </MacWindow>
    </main>
  );
}
