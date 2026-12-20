import { SymbolView, type SymbolWeight } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

type IconKey =
  | 'download-tray'
  | 'download-arrow'
  | 'download-tab'
  | 'videos-tab'
  | 'settings-tab'
  | 'link'
  | 'paste'
  | 'info'
  | 'close'
  | 'play'
  | 'share'
  | 'delete'
  | 'refresh'
  | 'eye'
  | 'eye-off'
  | 'wifi'
  | 'cloud'
  | 'key'
  | 'folder'
  | 'check'
  | 'warning'
  | 'chevron-right'
  | 'cancel';

type AndroidName =
  | 'download'
  | 'video_library'
  | 'settings'
  | 'link'
  | 'content_paste'
  | 'info'
  | 'close'
  | 'play_arrow'
  | 'ios_share'
  | 'delete'
  | 'refresh'
  | 'visibility'
  | 'visibility_off'
  | 'wifi'
  | 'cloud'
  | 'key'
  | 'folder'
  | 'check_circle'
  | 'warning'
  | 'chevron_right'
  | 'cancel';

const ICON_MAP: Record<IconKey, { ios: SFSymbol; android: AndroidName; web: AndroidName }> = {
  'download-tray': {
    ios: 'arrow.down.square.fill',
    android: 'download',
    web: 'download',
  },
  'download-arrow': {
    ios: 'arrow.down.to.line',
    android: 'download',
    web: 'download',
  },
  'download-tab': {
    ios: 'arrow.down.square.fill',
    android: 'download',
    web: 'download',
  },
  'videos-tab': {
    ios: 'play.square.stack.fill',
    android: 'video_library',
    web: 'video_library',
  },
  'settings-tab': {
    ios: 'gearshape.fill',
    android: 'settings',
    web: 'settings',
  },
  link: {
    ios: 'link',
    android: 'link',
    web: 'link',
  },
  paste: {
    ios: 'doc.on.clipboard',
    android: 'content_paste',
    web: 'content_paste',
  },
  info: {
    ios: 'info.circle',
    android: 'info',
    web: 'info',
  },
  close: {
    ios: 'xmark.circle.fill',
    android: 'close',
    web: 'close',
  },
  play: {
    ios: 'play.fill',
    android: 'play_arrow',
    web: 'play_arrow',
  },
  share: {
    ios: 'square.and.arrow.up',
    android: 'ios_share',
    web: 'ios_share',
  },
  delete: {
    ios: 'trash',
    android: 'delete',
    web: 'delete',
  },
  refresh: {
    ios: 'arrow.clockwise',
    android: 'refresh',
    web: 'refresh',
  },
  eye: {
    ios: 'eye',
    android: 'visibility',
    web: 'visibility',
  },
  'eye-off': {
    ios: 'eye.slash',
    android: 'visibility_off',
    web: 'visibility_off',
  },
  wifi: {
    ios: 'wifi',
    android: 'wifi',
    web: 'wifi',
  },
  cloud: {
    ios: 'cloud.fill',
    android: 'cloud',
    web: 'cloud',
  },
  key: {
    ios: 'key.fill',
    android: 'key',
    web: 'key',
  },
  folder: {
    ios: 'folder.fill',
    android: 'folder',
    web: 'folder',
  },
  check: {
    ios: 'checkmark.circle.fill',
    android: 'check_circle',
    web: 'check_circle',
  },
  warning: {
    ios: 'exclamationmark.triangle.fill',
    android: 'warning',
    web: 'warning',
  },
  'chevron-right': {
    ios: 'chevron.right',
    android: 'chevron_right',
    web: 'chevron_right',
  },
  cancel: {
    ios: 'xmark',
    android: 'cancel',
    web: 'cancel',
  },
};

export interface AppIconProps {
  name: IconKey;
  size?: number;
  color: ColorValue;
  weight?: SymbolWeight;
}

export function AppIcon({ name, size = 20, color, weight = 'medium' }: AppIconProps) {
  const mapped = ICON_MAP[name];
  return (
    <SymbolView
      name={mapped}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
    />
  );
}
