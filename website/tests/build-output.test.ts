import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

export const read = (path: string) => readFileSync(path, 'utf8');

it('renders a real note as independent HTML without private content', () => {
  const html = read('dist/notes/2026-12-08-0004/index.html');
  expect(html).toContain('Java 面向对象核心机制');
  expect(html).not.toContain('00-库务/日记');
});
