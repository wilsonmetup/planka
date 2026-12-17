// Light/dark preference for the app chrome, kept per browser; see Obsidian: enviromentclaude-planka-documenti.

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'planka:theme';
export const Themes = { LIGHT: 'light', DARK: 'dark' };

const listeners = new Set();

const readTheme = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === Themes.LIGHT ? Themes.LIGHT : Themes.DARK;
  } catch {
    return Themes.DARK;
  }
};

export const applyTheme = (theme = readTheme()) => {
  document.documentElement.dataset.theme = theme;
};

export const setTheme = (theme) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* empty */
  }

  applyTheme(theme);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTheme = () => useSyncExternalStore(subscribe, readTheme);
