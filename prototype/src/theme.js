import { useSyncExternalStore } from 'react';

const storageKey = 'peerup.theme';
const eventName = 'peerup-theme-change';

export function getTheme() {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme) {
  if (theme !== 'light' && theme !== 'dark') return;
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(storageKey, theme); } catch { /* Keep the choice for this visit. */ }
  window.dispatchEvent(new Event(eventName));
}

export function useTheme() {
  return useSyncExternalStore(
    callback => {
      if (typeof window === 'undefined') return () => {};
      window.addEventListener(eventName, callback);
      return () => window.removeEventListener(eventName, callback);
    },
    getTheme,
    () => 'light',
  );
}
