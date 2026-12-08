import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

export const read = (path: string) => readFileSync(path, 'utf8');

it('renders a real note as independent HTML without private content', () => {
  const html = read('dist/notes/2026-12-08-0004/index.html');
  expect(html).toContain('Java 面向对象核心机制');
  expect(html).not.toContain('00-库务/日记');
});

it('builds data-driven home, library and paired-note relations', () => {
  expect(read('dist/index.html')).toContain('Java 面向对象核心机制');
  expect(read('dist/library/index.html')).toContain('后端');
  expect(read('dist/library/index.html')).toContain('/library/%E5%90%8E%E7%AB%AF/java/java%E5%9F%BA%E7%A1%80/');
  expect(read('dist/notes/2026-12-08-0004/index.html')).toContain('/library/%E5%90%8E%E7%AB%AF/java/java%E5%9F%BA%E7%A1%80/');
  expect(read('dist/notes/2026-12-08-0005/index.html')).toContain('covers');
  expect(read('dist/index.html')).not.toContain('编程到底是什么');
});
