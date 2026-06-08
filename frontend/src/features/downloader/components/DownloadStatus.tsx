type DownloadStatusProps = {
  status: 'idle' | 'preparing' | 'started' | 'error';
};

const statusMessages = {
  idle: '',
  preparing: 'Preparando descarga...',
  started: 'Descarga iniciada.',
  error: 'Pega una URL valida de Instagram, TikTok, Facebook o YouTube.',
} as const;

export function DownloadStatus({ status }: DownloadStatusProps) {
  return (
    <div className={`status ${status === 'error' ? 'error' : ''}`} role="status">
      {statusMessages[status]}
    </div>
  );
}
