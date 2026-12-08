import { expect, it } from 'vitest';
import { buildKnowledgeTree } from '../src/lib/tree';

it('builds nested directories without hardcoded nodes', () => {
  const tree = buildKnowledgeTree([
    { relativePath: '后端/Java/Java基础/A.md', title: 'A', url: '/notes/1/' },
    { relativePath: '后端/Java/Java基础/B.md', title: 'B', url: '/notes/2/' }
  ] as any);
  expect(tree[0].title).toBe('后端');
  expect(tree[0].children[0].children[0].children.map((node: any) => node.title))
    .toEqual(['A', 'B']);
});
