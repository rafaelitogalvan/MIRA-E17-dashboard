import { create } from 'zustand';

export type MiraTheme = 'light';

interface ThemeStore {
  theme: MiraTheme;
}

if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-theme', 'light');
}

export const useThemeStore = create<ThemeStore>(() => ({
  theme: 'light',
}));
