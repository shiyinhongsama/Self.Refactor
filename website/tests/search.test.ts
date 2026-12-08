import { expect, it } from 'vitest';
import { fallbackSearch } from '../src/scripts/search';

const notes = [
  { title: 'Java 面向对象核心机制', url: '/notes/4/', text: '继承 多态 动态分派', tags: ['stack/java'] },
  { title: 'Java 基本语法', url: '/notes/2/', text: '数组 字符串 异常', tags: ['stack/java'] }
];

it('finds Chinese body text and ranks title matches first', () => {
  expect(fallbackSearch(notes, '动态分派')[0].url).toBe('/notes/4/');
  expect(fallbackSearch(notes, '面向对象')[0].url).toBe('/notes/4/');
  expect(fallbackSearch(notes, '不存在的词')).toEqual([]);
  expect(fallbackSearch(notes, '  ')).toEqual([]);
});

it('finds metadata case-insensitively', () => {
  expect(fallbackSearch(notes, 'STACK/JAVA')).toHaveLength(2);
});
