import type { Theme } from '../db/types';

export function applyTheme(theme: Theme): void {
  const light = theme === 'light' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.className = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f3f5fa' : '#0b1020');
  try {
    localStorage.setItem('packwise-theme', theme);
  } catch {
    /* ignorieren */
  }
}
