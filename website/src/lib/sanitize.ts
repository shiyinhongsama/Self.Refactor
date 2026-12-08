import { defaultSchema } from 'rehype-sanitize';
import { visit } from 'unist-util-visit';

export const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'aside', 'details', 'summary'],
  attributes: {
    ...defaultSchema.attributes,
    '*': [...(defaultSchema.attributes?.['*'] ?? []), 'className', 'id', 'role', 'ariaLabel'],
    'span': [...(defaultSchema.attributes?.span ?? []), 'style'],
    'div': [...(defaultSchema.attributes?.div ?? []), 'style'],
    'pre': [...(defaultSchema.attributes?.pre ?? []), 'style'],
    'code': [...(defaultSchema.attributes?.code ?? []), 'style'],
    'a': [
      ...(defaultSchema.attributes?.a ?? []),
      ['target', '_blank'],
      ['rel', 'noopener', 'noreferrer']
    ]
  }
};

export function rehypeExternalLinks() {
  return (tree: any) => {
    visit(tree, 'element', (node: any) => {
      if (node.tagName !== 'a' || !/^https?:\/\//i.test(String(node.properties?.href ?? ''))) return;
      node.properties.target = '_blank';
      node.properties.rel = ['noopener', 'noreferrer'];
    });
  };
}
