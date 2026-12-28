import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';

export const read = (path: string) => readFileSync(path, 'utf8');

const noteLinks = (html: string) =>
  [...html.matchAll(/href="\/notes\/([^"]+)"/g)].map(match => decodeURIComponent(match[1]).replace(/\/$/, ''));

it('renders a real note as independent HTML without private content', () => {
  const html = read('dist/notes/2026-12-08-0004/index.html');
  expect(html).toContain('Java 面向对象核心机制');
  expect(html).not.toContain('00-库务/日记');
});

it('renders wiki-links inside the note body and leaves unpublished targets unlinked', () => {
  const html = read('dist/notes/2026-12-07-0004/index.html');
  const body = JSDOM.fragment(html).querySelector('.markdown-body')!;
  expect(body.querySelector('a[href="/notes/2026-12-07-0005/"]')?.textContent).toBe('前端');
  expect(body.textContent).not.toContain('[[前端]]');
  expect(body.querySelector('span.unresolved-link')?.textContent).toBe('词表');
});

it('builds data-driven home, library and paired-note relations', () => {
  const home = read('dist/index.html');
  const linked = noteLinks(home);
  expect(linked.length).toBeGreaterThan(0);
  expect(linked.every(uid => existsSync(`dist/notes/${uid}/index.html`))).toBe(true);
  expect(read('dist/library/index.html')).toContain('后端');
  expect(read('dist/library/index.html')).toContain('/library/%E5%90%8E%E7%AB%AF/java/java%E5%9F%BA%E7%A1%80/');
  expect(read('dist/notes/2026-12-08-0004/index.html')).toContain('/library/%E5%90%8E%E7%AB%AF/java/java%E5%9F%BA%E7%A1%80/');
  expect(read('dist/notes/2026-12-08-0005/index.html')).toContain('covers');
  expect(read('dist/index.html')).not.toContain('编程到底是什么');
});

it('restores the particle home with real routes and no demo hash links', () => {
  const html = read('dist/index.html');
  expect(html).toContain('data-particle-field');
  expect(html).toContain('data-particle-canvas');
  expect(html).toContain('CLICK TO EMIT A PULSE');
  expect(noteLinks(html).length).toBeGreaterThan(0);
  expect(html).toContain('href="/library/"');
  expect(html).toContain('href="/map/"');
  expect(html).not.toContain('#/lesson/');
  expect(html).not.toContain('class="orbit-svg"');
});

it('builds independent development and production search indexes', () => {
  const index = JSON.parse(read('dist/search-index.json'));
  expect(index.some((note: { title: string }) => note.title === 'Java 面向对象核心机制')).toBe(true);
  expect(index).toHaveLength(readdirSync('dist/notes').length);
  expect(index.every((note: { url: string }) => !decodeURIComponent(note.url).includes('00-库务/日记'))).toBe(true);
  expect(existsSync('dist/pagefind/pagefind.js')).toBe(true);
});

it('builds graph data on demand instead of embedding it in the map page', () => {
  const graph = JSON.parse(read('dist/graph.json'));
  expect(graph.nodes.length).toBeGreaterThan(13);
  expect(graph.links.length).toBeGreaterThan(13);
  expect(JSON.stringify(graph)).not.toContain('00-库务/日记');
  expect(read('dist/map/index.html')).not.toContain('"nodes":');
});

it('uses the Self.Refactor brand across public pages and metadata', () => {
  const home = read('dist/index.html');
  const library = read('dist/library/index.html');
  const note = read('dist/notes/2026-12-08-0004/index.html');
  for (const html of [home, library, note]) {
    const brandRegions = [
      html.match(/<title>[\s\S]*?<\/title>/)![0],
      html.match(/<header class="site-header">[\s\S]*?<\/header>/)![0],
      html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)![0]
    ];
    for (const region of brandRegions) {
      expect(region).toContain('Self.Refactor');
      expect(region).not.toContain('代码星图');
      expect(region).not.toContain('CODE ATLAS');
    }
  }
  expect(home).toContain('A LIVING KNOWLEDGE ARCHIVE');
  expect(home).toContain('© 2026 SELF.REFACTOR');
});

it('ships the Mermaid full-screen viewer with note pages', () => {
  const scripts = readdirSync('dist/_astro')
    .filter(file => file.endsWith('.js'))
    .map(file => read(`dist/_astro/${file}`))
    .join('\n');
  expect(scripts).toContain('mermaid-viewer-stage');
  expect(scripts).toContain('data-mermaid-zoom-in');
  expect(scripts).toContain('放大查看第');
});

it('builds a useful 404 page and preserves sanitized code highlighting', () => {
  const notFound = read('dist/404.html');
  expect(notFound).toContain('没有找到这篇笔记');
  expect(notFound).toContain('href="/library/?search=1"');
  expect(existsSync('dist/404.html')).toBe(true);
  expect(read('dist/notes/2026-12-08-0004/index.html')).toMatch(/<pre[^>]*style=/);
});
