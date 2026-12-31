import { readFileSync } from 'node:fs';
import fg from 'fast-glob';
import { JSDOM } from 'jsdom';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { expect, it } from 'vitest';
import { atlasConfig } from '../../atlas.config.mjs';
import { readPublishedNotes } from '../src/lib/assets-integration';
import type { GraphModel } from '../src/lib/graph';
import { buildRegistry } from '../src/lib/registry';
import type { SearchDocument } from '../src/scripts/search';

const base = atlasConfig.base.replace(/\/$/, '');
const registry = buildRegistry(await readPublishedNotes());
const notes = new Map(registry.notes.map(note => [decodeURIComponent(note.url), note]));
const output = fg.sync('**/*', { cwd: 'dist', onlyFiles: true });
const files = output.filter(file => file.endsWith('.html'));
const route = (file: string) => `/${file}`.replace(/\/index\.html$/, '/');
const routes = new Set(output.map(file => base + route(file)));

it('publishes exactly the same notes in HTML, search and the graph', () => {
  const search: SearchDocument[] = JSON.parse(readFileSync('dist/search-index.json', 'utf8'));
  const graph: GraphModel = JSON.parse(readFileSync('dist/graph.json', 'utf8'));
  const pages = files.filter(file => file.startsWith('notes/')).map(route);
  expect(pages.sort()).toEqual([...notes.keys()].sort());

  const identities = (items: { title: string; url: string }[], prefix = '') =>
    items.map(({ title, url }) => [title, prefix + url]).sort(([a], [b]) => a.localeCompare(b));
  expect(identities(search)).toEqual(identities(registry.notes, base));
  expect(identities(graph.nodes.filter(node => node.kind === 'note'))).toEqual(identities(registry.notes));
});

it('links the source reading MOC to published articles, not just plain titles', () => {
  const moc = registry.byTitle.get('源码阅读')!;
  const page = JSDOM.fragment(readFileSync(`dist${moc.url}index.html`, 'utf8'));
  const body = page.querySelector('.markdown-body')!;
  const readings = registry.notes.filter(note =>
    note.data.domain === '源码阅读' && moc.body?.includes(`[[${note.title}]]`)
  );
  expect(readings.length).toBeGreaterThan(0);
  for (const note of readings) {
    expect(body.querySelector(`a[href="${base}${note.url}"]`)?.textContent).toBe(note.title);
    expect(routes.has(base + decodeURIComponent(note.url))).toBe(true);
  }
});

const markdown = unified().use(remarkParse).use(remarkGfm);

// 独立读取正文文本节点，不复用渲染插件，也不把代码示例或附件当成双链。
function expectedLinks(source: string) {
  const links: { label: string; href: string | null }[] = [];
  if (!source.includes('[[')) return links;
  visit(markdown.parse(source), 'text', (node, _, parent) => {
    if (parent?.type === 'link' || parent?.type === 'linkReference') return;
    for (const [, raw] of node.value.matchAll(/(?<!!)\[\[([^\]\n]+)\]\]/g)) {
      const [destination, alias] = raw.split('|');
      const [title, heading] = destination.split('#');
      const target = registry.byTitle.get(title.trim());
      const fragment = heading ? `#${encodeURI(heading)}` : '';
      links.push({ label: alias || title, href: target ? base + target.url + fragment : null });
    }
  });
  return links;
}

it.each(files)('checks site routes, heading anchors and body wiki-links in %s', file => {
  const page = JSDOM.fragment(readFileSync(`dist/${file}`, 'utf8'));
  for (const link of page.querySelectorAll('a[href^="/"]:not([href^="//"])')) {
    const href = link.getAttribute('href')!;
    const path = decodeURIComponent(href.split(/[?#]/)[0]);
    expect(routes.has(path), `${file} → ${href}`).toBe(true);
  }
  for (const link of page.querySelectorAll('.note-toc a')) {
    const href = link.getAttribute('href')!;
    expect(href).toMatch(/^#.+/);
    expect(page.getElementById(decodeURIComponent(href.slice(1))), `${file} → ${href}`).not.toBeNull();
  }

  const note = notes.get(route(file));
  if (!note) return;
  expect(page.querySelector('.lesson-header h1')?.textContent).toBe(note.title);
  const body = page.querySelector('.markdown-body[data-pagefind-body]')!;
  const links = body.querySelectorAll(`a[href^="${base}/notes/"], span.unresolved-link:not(.missing-asset)`);
  const actual = Array.from(links, link => ({ label: link.textContent, href: link.getAttribute('href') }));
  expect(actual, note.id).toEqual(expectedLinks(note.body ?? ''));
});
