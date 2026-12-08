import { expect, it } from 'vitest';
import { readJson, writeJson } from '../src/scripts/storage';

it('falls back on corrupt local state and survives storage failures', () => {
  const values = new Map([['bad', '{broken']]);
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); }
  } as Storage;

  expect(readJson(storage, 'bad', [])).toEqual([]);
  expect(writeJson(storage, 'ok', { page: 1 })).toBe(true);
  expect(readJson(storage, 'ok', {})).toEqual({ page: 1 });

  const unavailable = {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); }
  } as unknown as Storage;
  expect(readJson(unavailable, 'theme', 'light')).toBe('light');
  expect(writeJson(unavailable, 'theme', 'dark')).toBe(false);
});
