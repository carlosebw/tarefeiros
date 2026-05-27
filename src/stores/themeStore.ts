import { create } from 'zustand';
import * as FileSystem from 'expo-file-system';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  isLoaded: boolean;
  setMode: (mode: ThemeMode) => void;
  loadFromDisk: () => Promise<void>;
}

const THEME_FILE = (FileSystem.documentDirectory ?? '') + 'app-theme.json';

export const useThemeStore = create<ThemeState>((set) => ({
  mode: 'system',
  isLoaded: false,
  setMode: (mode) => {
    set({ mode });
    FileSystem.writeAsStringAsync(THEME_FILE, JSON.stringify({ mode })).catch(() => {});
  },
  loadFromDisk: async () => {
    try {
      const info = await FileSystem.getInfoAsync(THEME_FILE);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(THEME_FILE);
        const parsed = JSON.parse(content) as { mode?: ThemeMode };
        set({ mode: parsed.mode ?? 'system', isLoaded: true });
        return;
      }
    } catch {
      // ignore read errors
    }
    set({ isLoaded: true });
  },
}));
