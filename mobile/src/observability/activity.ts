import Constants from 'expo-constants';
import { AppState, Platform } from 'react-native';
import type { PlatformId } from '@/constants/design';
import { sendTelemetry } from './transport';

type Action = 'app.open' | 'app.foreground' | 'app.background' | 'download.start' |
  'download.success' | 'download.failure' | 'download.cancelled';

// A new random identifier per JS runtime. It is never stored on the device.
const sessionId = Array.from({ length: 4 }, () =>
  Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0'),
).join('');
let opened = false;
let lastState: string | null = null;

export function trackActivity(action: Action, platform?: PlatformId, durationMs?: number) {
  const os = Platform.OS;
  if (os !== 'ios' && os !== 'android' && os !== 'web') return;
  const version = Constants.expoConfig?.version ?? 'unknown';
  const nativeBuild = os === 'ios' ? Constants.platform?.ios?.buildNumber : null;
  const buildNumber = typeof nativeBuild === 'string' && /^[0-9.]{1,20}$/.test(nativeBuild) ? nativeBuild : undefined;
  const appVersion = /^[A-Za-z0-9.+_-]{1,40}$/.test(version) ? version : 'unknown';
  sendTelemetry('/activity', {
    action, sessionId, os, appVersion, buildNumber,
    ...(platform ? { platform } : {}),
    ...(durationMs !== undefined ? { durationMs: Math.min(86400000, Math.max(0, Math.round(durationMs))) } : {}),
  });
}

export function observeAppActivity() {
  function onState(state: string) {
    if (state === lastState) return;
    const previous = lastState;
    lastState = state;
    if (state === 'active') {
      if (!opened) { opened = true; trackActivity('app.open'); }
      else if (previous === 'background' || previous === 'inactive') trackActivity('app.foreground');
    } else if (state === 'background' && opened) {
      trackActivity('app.background');
    }
  }
  if (AppState.currentState) onState(AppState.currentState);
  const subscription = AppState.addEventListener('change', onState);
  return () => subscription.remove();
}
