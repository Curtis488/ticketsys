import { useSyncExternalStore } from 'react';

// The choice is 'light', 'dark' or 'device'. The theme is what's showing: 'light' or 'dark'.
// A small script in index.html applies it before the page first appears.
const root = document.documentElement;
const deviceDark = matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

const getChoice = () => localStorage.getItem('theme') || 'device';
const getTheme = () => root.dataset.theme;

function update() {
  const choice = getChoice();
  root.dataset.theme = choice === 'device' ? (deviceDark.matches ? 'dark' : 'light') : choice;
  listeners.forEach((listener) => listener());
}

deviceDark.addEventListener('change', update);

export function setThemeChoice(choice) {
  if (choice === 'device') localStorage.removeItem('theme');
  else localStorage.setItem('theme', choice);
  update();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useTheme = () => ({
  choice: useSyncExternalStore(subscribe, getChoice),
  theme: useSyncExternalStore(subscribe, getTheme),
});
