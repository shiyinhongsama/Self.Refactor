import { describe, expect, it } from 'vitest';
import { rehypeExternalLinks, sanitizeSchema } from '../src/lib/sanitize';

describe('HTML publishing safety', () => {
  it('adds safe isolation to external links only', () => {
    const tree: any = {
      type: 'root',
      children: [
        { type: 'element', tagName: 'a', properties: { href: 'https://example.com' }, children: [] },
        { type: 'element', tagName: 'a', properties: { href: '/notes/1/' }, children: [] }
      ]
    };
    rehypeExternalLinks()(tree);
    expect(tree.children[0].properties.target).toBe('_blank');
    expect(tree.children[0].properties.rel).toEqual(['noopener', 'noreferrer']);
    expect(tree.children[1].properties.rel).toBeUndefined();
  });

  it('does not allow executable or embedded content in note HTML', () => {
    expect(sanitizeSchema.tagNames).not.toContain('script');
    expect(sanitizeSchema.tagNames).not.toContain('iframe');
    expect(sanitizeSchema.attributes['*']).not.toContain('onClick');
    expect(sanitizeSchema.attributes.pre).toContain('style');
  });
});
