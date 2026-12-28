import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { describe, expect, it, vi } from 'vitest';
import { atlasConfig } from '../../atlas.config.mjs';
import { parseCallout, remarkObsidian, splitObsidianText } from '../src/lib/remark-obsidian';

describe('Obsidian text transforms', () => {
  it('finds links without touching inline code', () => {
    const parts = splitObsidianText('看 [[A|别名]] 和 `[[代码]]`，以及 ![[assets/a.png]]');
    expect(parts.filter(part => part.kind !== 'text')).toEqual([
      { kind: 'link', raw: 'A|别名' },
      { kind: 'embed', raw: 'assets/a.png' }
    ]);
  });

  it('resolves aliases and headings without linking code examples', async () => {
    const targets = [{ id: '项目/A.md', data: { title: 'A', uid: '1' } }];
    const markdown = await createMarkdownProcessor({
      remarkPlugins: [[remarkObsidian, { targets, strict: true }]],
      syntaxHighlight: false
    });
    const { code } = await markdown.render('[[A#intro|简介]] 和 [[A#继承|示意]] 和 `[[示例]]`\n\n```md\n[[示例]]\n```');
    const base = atlasConfig.base.replace(/\/$/, '');
    expect(code).toContain(`<a href="${base}/notes/1/#intro">简介</a>`);
    expect(code).toContain(`<a href="${base}/notes/1/#${encodeURI('继承')}">示意</a>`);
    expect(code.match(/\[\[示例\]\]/g)).toHaveLength(2);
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
    const tree: any = {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', value: '![[assets/not-found.png]]' }] }]
    };
    remarkObsidian({ targets: [] })(tree, { path: '项目/来源.md' });
    const placeholder = tree.children[0].children[0];
    expect(placeholder.data.hName).toBe('span');
    expect(placeholder.data.hProperties.className).toContain('unresolved-link');
    expect(placeholder.value).toContain('assets/not-found.png');
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('项目/来源.md'));
    warning.mockRestore();
  });
});
