import { withBase } from '../lib/url';
import { fallbackSearch } from './search';
import type { SearchDocument, SearchResult } from './search';

interface PagefindData {
  url: string;
  excerpt: string;
  meta?: { title?: string };
}
interface PagefindApi {
  search(query: string): Promise<{ results: Array<{ data(): Promise<PagefindData> }> }>;
}

type DisplayResult = Pick<SearchResult, 'title' | 'url' | 'excerpt'>;

export function initSearch(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
  const input = document.querySelector<HTMLInputElement>('[data-search-input]');
  const results = document.querySelector<HTMLUListElement>('[data-search-results]');
  const status = document.querySelector<HTMLElement>('[data-search-status]');
  if (!dialog || !input || !results || !status) return;

  let documents: Promise<SearchDocument[]> | undefined;
  let pagefind: Promise<PagefindApi> | undefined;
  let sequence = 0;
  const controller = new AbortController();
  const { signal } = controller;

  const loadDocuments = () => {
    documents ??= fetch(withBase('/search-index.json')).then(response => {
      if (!response.ok) throw new Error(`search index ${response.status}`);
      return response.json() as Promise<SearchDocument[]>;
    }).catch(error => { documents = undefined; throw error; });
    return documents;
  };
  const loadPagefind = () => {
    pagefind ??= import(/* @vite-ignore */ withBase('/pagefind/pagefind.js')) as Promise<PagefindApi>;
    pagefind.catch(() => { pagefind = undefined; });
    return pagefind;
  };
  const queryPagefind = async (query: string): Promise<DisplayResult[]> => {
    const api = await loadPagefind();
    const response = await api.search(query);
    return Promise.all(response.results.slice(0, 20).map(async result => {
      const data = await result.data();
      return {
        title: data.meta?.title?.replace(/\s*·\s*Self\.Refactor$/, '') || data.url,
        url: data.url,
        excerpt: data.excerpt.replace(/<[^>]+>/g, '')
      };
    }));
  };

  const open = () => {
    if (!dialog.open) dialog.showModal();
    input.focus();
    if (import.meta.env.DEV) void loadDocuments().catch(() => {
      status.textContent = '搜索暂不可用，请稍后重试';
    });
  };
  const render = (items: DisplayResult[]) => {
    results.replaceChildren();
    for (const item of items) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.url;
      const title = document.createElement('strong');
      title.textContent = item.title;
      const excerpt = document.createElement('span');
      excerpt.textContent = item.excerpt;
      link.append(title, excerpt);
      li.append(link);
      results.append(li);
    }
    status.textContent = items.length ? `找到 ${items.length} 条相关内容` : '没有找到相关内容，换个关键词试试。';
  };
  const search = async () => {
    const query = input.value.trim();
    const current = ++sequence;
    if (!query) {
      results.replaceChildren();
      status.textContent = '输入关键词，搜索标题、正文与标签。';
      return;
    }
    status.textContent = '正在搜索…';
    try {
      const items = import.meta.env.DEV
        ? fallbackSearch(await loadDocuments(), query)
        : await queryPagefind(query);
      if (current === sequence) render(items);
    } catch {
      if (current === sequence) {
        results.replaceChildren();
        status.textContent = '搜索暂不可用，请稍后重试';
      }
    }
  };

  document.querySelectorAll('[data-search-open]').forEach(button => button.addEventListener('click', open, { signal }));
  document.querySelector('[data-search-close]')?.addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }, { signal });
  dialog.addEventListener('close', () => { document.querySelector<HTMLElement>('[data-search-open]')?.focus(); }, { signal });
  input.addEventListener('input', () => void search(), { signal });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      results.querySelector<HTMLAnchorElement>('a')?.click();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      results.querySelector<HTMLAnchorElement>('a')?.focus();
    }
  }, { signal });
  results.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = [...results.querySelectorAll<HTMLAnchorElement>('a')];
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (current < 0) return;
    event.preventDefault();
    if (event.key === 'ArrowUp' && current === 0) input.focus();
    else links[(current + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length]?.focus();
  }, { signal });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  }, { signal });
  if (new URLSearchParams(window.location.search).get('search') === '1') open();
  window.addEventListener('pagehide', () => controller.abort(), { once: true });
}
