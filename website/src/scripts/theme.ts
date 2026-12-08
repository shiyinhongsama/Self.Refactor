import { renderMermaids } from './mermaid';
import { readJson, writeJson } from './storage';

type Theme = 'light' | 'dark';

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('night', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#18211c' : '#f7f6f0');
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach(button => {
    button.setAttribute('aria-label', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    button.setAttribute('title', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    button.textContent = theme === 'dark' ? '☀' : '☾';
  });
}

export function initTheme(): void {
  let storage: Storage | undefined;
  try { storage = window.localStorage; } catch { /* 禁用存储时仍可使用当前页面。 */ }

  const saved = storage ? readJson<unknown>(storage, 'atlas-theme', null) : null;
  const initial: Theme = saved === 'dark' || saved === 'light'
    ? saved
    : document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(initial);

  const controller = new AbortController();
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      if (storage) writeJson(storage, 'atlas-theme', next);
      if (document.querySelector('.mermaid')) void renderMermaids(next);
    }, { signal: controller.signal });
  });
  window.addEventListener('pagehide', () => controller.abort(), { once: true });
}
