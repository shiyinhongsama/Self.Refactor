import { describe, expect, it } from 'vitest';
import { buildRegistry, noteUrl } from '../src/lib/registry';
import { resolveWikiLink } from '../src/lib/links';

const entry = (id: string, data: Record<string, unknown>): any => ({ id, body: '', data });

describe('note registry', () => {
  it('uses uid as stable URL and supports title alias links', () => {
    const registry = buildRegistry([
      entry('后端/Java/A.md', { uid: '2026-12-08-0004', title: '面向对象' }),
      entry('项目/B.md', { uid: '2026-12-08-0006', title: '静态网站', related: ['[[面向对象]]'] })
    ]);
    const target = registry.byTitle.get('面向对象')!;
    expect(noteUrl(target)).toBe('/notes/2026-12-08-0004/');
    expect(resolveWikiLink(registry, '项目/B.md', '面向对象#继承|OOP').url)
      .toBe('/notes/2026-12-08-0004/#继承');
    expect(target.backlinks).toContain('项目/B.md');
  });

  it('rejects duplicate uid and duplicate title', () => {
    expect(() => buildRegistry([
      entry('后端/A.md', { uid: '1', title: 'A' }),
      entry('后端/B.md', { uid: '1', title: 'B' })
    ])).toThrow(/uid.*后端\/A\.md.*后端\/B\.md/i);
    expect(() => buildRegistry([
      entry('后端/A.md', { uid: '1', title: '同名' }),
      entry('项目/B.md', { uid: '2', title: '同名' })
    ])).toThrow(/标题/);
  });

  it('falls back to a path URL without uid', () => {
    const registry = buildRegistry([entry('项目/无 UID.md', { title: '无 UID' })]);
    expect(registry.notes[0].url).toBe('/notes/_by-path/%E9%A1%B9%E7%9B%AE/%E6%97%A0%20UID/');
    expect(registry.warnings[0]).toContain('项目/无 UID.md');
  });

  it('matches preloaded wiki-link targets even when Astro slugifies the entry id', () => {
    const filePath = '项目/无 UID.md';
    const preloaded = buildRegistry([{ id: filePath, data: {} }]);
    const page = buildRegistry([{ id: '项目/无-uid', filePath, data: {} }]).notes[0];
    expect(page.title).toBe('无 UID');
    expect(resolveWikiLink(preloaded, '项目/来源.md', page.title).url).toBe(page.url);
  });

  it('fails strict link resolution with the source note path', () => {
    const previous = process.env.ATLAS_STRICT_LINKS;
    process.env.ATLAS_STRICT_LINKS = '1';
    try {
      const registry = buildRegistry([entry('项目/来源.md', { title: '来源' })]);
      expect(() => resolveWikiLink(registry, '项目/来源.md', '不存在的笔记'))
        .toThrow('项目/来源.md：失效双链 [[不存在的笔记]]');
    } finally {
      if (previous === undefined) delete process.env.ATLAS_STRICT_LINKS;
      else process.env.ATLAS_STRICT_LINKS = previous;
    }
  });
});
