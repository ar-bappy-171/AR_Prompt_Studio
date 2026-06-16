'use client';

import { createContext, useContext, useCallback, useSyncExternalStore } from 'react';
import type { ThemeOption } from '@/lib/types';

interface ThemeContextType {
  theme: ThemeOption;
  setTheme: (theme: ThemeOption) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

const STORAGE_KEY = 'ar-prompt-studio-theme';

function getStoredTheme(): ThemeOption {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore
  }
  return 'dark';
}

let listeners: (() => void)[] = [];
let currentTheme: ThemeOption | null = null;

function getThemeSnapshot(): ThemeOption {
  if (currentTheme === null) {
    currentTheme = getStoredTheme();
    // Apply theme class on initial read
    if (typeof window !== 'undefined') {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      root.classList.add(currentTheme);
    }
  }
  return currentTheme;
}

function getServerSnapshot(): ThemeOption {
  return 'dark';
}

function subscribeTheme(listener: () => void): () => void {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function setThemeValue(theme: ThemeOption) {
  currentTheme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
  listeners.forEach((l) => l());
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerSnapshot);

  const setTheme = useCallback((newTheme: ThemeOption) => {
    setThemeValue(newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = getThemeSnapshot();
    setThemeValue(current === 'dark' ? 'light' : 'dark');
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
