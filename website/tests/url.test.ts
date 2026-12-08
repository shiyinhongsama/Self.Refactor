import { expect, it } from 'vitest';
import { libraryUrl, withBase } from '../src/lib/url';

it('joins internal paths with root and subpath bases', () => {
  expect(withBase('/notes/1/', '/')).toBe('/notes/1/');
  expect(withBase('/notes/1/', '/atlas/')).toBe('/atlas/notes/1/');
});

it('matches Astro lower-case directory routes on case-sensitive hosts', () => {
  expect(libraryUrl('后端/Java/Java基础')).toBe('/library/%E5%90%8E%E7%AB%AF/java/java%E5%9F%BA%E7%A1%80/');
  expect(libraryUrl('后端/Java/Java基础', '/kb/')).toBe('/kb/library/%E5%90%8E%E7%AB%AF/java/java%E5%9F%BA%E7%A1%80/');
});
