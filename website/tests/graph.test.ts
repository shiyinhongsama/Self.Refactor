import { expect, it } from 'vitest';
import { buildRegistry } from '../src/lib/registry';
import { buildGraph } from '../src/lib/graph';

it('creates directory, related and covers edges without coordinates in source', () => {
  const registry = buildRegistry([
    { id: '后端/Java/A.md', body: '正文见 [[面试]]。', data: { uid: '1', title: '学习', related: ['[[面试]]'] } },
    { id: '面试/后端/Java/B.md', body: '', data: { uid: '2', title: '面试', covers: ['[[学习]]'] } }
  ]);
  const graph = buildGraph(registry);

  expect(graph.nodes.some(node => node.id === 'dir:后端/Java')).toBe(true);
  expect(graph.links).toEqual(expect.arrayContaining([
    expect.objectContaining({ source: 'note:1', target: 'note:2', kind: 'related' }),
    expect.objectContaining({ source: 'note:2', target: 'note:1', kind: 'covers' }),
    expect.objectContaining({ source: 'note:1', target: 'note:2', kind: 'body' }),
    expect.objectContaining({ source: 'dir:后端/Java', target: 'note:1', kind: 'directory' })
  ]));
  expect(graph.nodes.every(node => !('x' in node) && !('y' in node))).toBe(true);
  expect(graph.nodes.find(node => node.id === 'dir:后端/Java')?.url)
    .toBe('/library/%E5%90%8E%E7%AB%AF/java/');
});
