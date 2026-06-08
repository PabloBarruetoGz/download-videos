import type { FormEvent } from 'react';
import type { Platform } from '@/types/platform';
import { platformBadges } from '@/utils/platform';

type DownloadFormProps = {
  platform: Platform | null;
  url: string;
  onUrlChange: (value: string) => void;
  onSubmit: () => void;
};

export function DownloadForm({ platform, url, onUrlChange, onSubmit }: DownloadFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="search" onSubmit={handleSubmit}>
      <div className="field">
        <span className="badge">{platform ? platformBadges[platform] : 'URL'}</span>
        <input
          autoComplete="off"
          onChange={(event) => onUrlChange(event.target.value)}
          placeholder="Pega aqui el enlace del video"
          required
          type="url"
          value={url}
        />
      </div>
      <button type="submit">
        <span className="button-icon" aria-hidden="true">
          ↓
        </span>
        Descargar
      </button>
    </form>
  );
}
