import { describe, expect, it, vi } from 'vitest';
import { buildRegistry } from '../src/lib/registry';
import { parseCallout, remarkObsidian, setActiveRegistry, splitObsidianText } from '../src/lib/remark-obsidian';

describe('Obsidian text transforms', () => {
  it('finds links without touching inline code', () => {
    const parts = splitObsidianText('看 [[A|别名]] 和 `[[代码]]`，以及 ![[assets/a.png]]');
    expect(parts.filter(part => part.kind !== 'text')).toEqual([
      { kind: 'link', raw: 'A|别名' },
      { kind: 'embed', raw: 'assets/a.png' }
    ]);
  });

  it('removes NUL from source text', () => {
    expect(splitObsidianText('A\0B')[0]).toEqual({ kind: 'text', value: 'AB' });
  });

  it('recognizes Obsidian callout kind and optional title', () => {
    expect(parseCallout('[!warning] 版本边界')).toEqual({ kind: 'warning', title: '版本边界' });
    expect(parseCallout('普通引用')).toBeNull();
  });

  it('renders a visible placeholder for a missing embedded asset', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setActiveRegistry(buildRegistry([{ id: '项目/来源.md', body: '', data: { title: '来源' } }]));
    const tree: any = {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', value: '![[assets/not-found.png]]' }] }]
    };
    remarkObsidian()(tree, { path: '项目/来源.md' });
    const placeholder = tree.children[0].children[0];
    expect(placeholder.data.hName).toBe('span');
    expect(placeholder.data.hProperties.className).toContain('unresolved-link');
    expect(placeholder.value).toContain('assets/not-found.png');
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('项目/来源.md'));
    warning.mockRestore();
  });
});
