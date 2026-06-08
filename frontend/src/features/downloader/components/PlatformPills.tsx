import type { Platform } from '@/types/platform';
import { platformLabels } from '@/utils/platform';

const platforms: Platform[] = ['youtube', 'tiktok', 'instagram', 'facebook'];

type PlatformPillsProps = {
  activePlatform: Platform | null;
};

export function PlatformPills({ activePlatform }: PlatformPillsProps) {
  return (
    <div className="platforms" aria-label="Plataformas soportadas">
      {platforms.map((platform) => (
        <span className={activePlatform === platform ? 'active' : undefined} key={platform}>
          {platformLabels[platform]}
        </span>
      ))}
    </div>
  );
}
