export interface TreeNode {
  title: string;
  path: string;
  url?: string;
  children: TreeNode[];
}

export function buildKnowledgeTree(
  notes: Array<{ relativePath: string; title: string; url: string }>
): TreeNode[] {
  const root: TreeNode = { title: '', path: '', children: [] };
  for (const note of notes) {
    const parts = note.relativePath.replace(/\.md$/, '').split('/');
    let parent = root;
    parts.forEach((part, index) => {
      const path = parts.slice(0, index + 1).join('/');
      let node = parent.children.find(child => child.title === part);
      if (!node) {
        node = { title: part, path, children: [] };
        parent.children.push(node);
      }
      if (index === parts.length - 1) {
        node.title = note.title;
        node.url = note.url;
      }
      parent = node;
    });
  }
  return root.children;
}
