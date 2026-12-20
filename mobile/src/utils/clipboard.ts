import { Platform } from 'react-native';

export async function readClipboardText(): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        return text.trim() || null;
      }
    } catch {
      return null;
    }
    return null;
  }

  try {
    const Clipboard = await import('expo-clipboard');
    const text = await Clipboard.getStringAsync();
    return text.trim() || null;
  } catch {
    return null;
  }
}
