import { visit } from 'unist-util-visit';
import { resolveWikiLink } from './links';
import type { NoteRegistry } from './types';

let activeRegistry: NoteRegistry | undefined;

export function setActiveRegistry(registry: NoteRegistry): void {
  activeRegistry = registry;
}

export type ObsidianPart =
  | { kind: 'text'; value: string }
  | { kind: 'link'; raw: string }
  | { kind: 'embed'; raw: string };

export function splitObsidianText(input: string): ObsidianPart[] {
  const text = input.replace(/\0/g, '');
  const protectedRanges: Array<[number, number]> = [];
  for (const match of text.matchAll(/`[^`\n]*`/g)) {
    protectedRanges.push([match.index, match.index + match[0].length]);
  }
  const isProtected = (index: number) => protectedRanges.some(([start, end]) => index >= start && index < end);
  const result: ObsidianPart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/(!?)\[\[([^\]\n]+)\]\]/g)) {
    if (isProtected(match.index)) continue;
    if (match.index > cursor) result.push({ kind: 'text', value: text.slice(cursor, match.index) });
    result.push({ kind: match[1] ? 'embed' : 'link', raw: match[2] });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) result.push({ kind: 'text', value: text.slice(cursor) });
  return result;
}

export function parseCallout(input: string): { kind: string; title: string } | null {
  const match = input.match(/^\[!([a-z-]+)\](?:\s+(.*))?$/i);
  return match ? { kind: match[1].toLowerCase(), title: match[2] ?? '' } : null;
}

export function remarkObsidian() {
  return (tree: any, file: any) => {
    visit(tree, 'text', (node: any, index: number | undefined, parent: any) => {
      if (!parent || index === undefined || !activeRegistry) return;
      const parts = splitObsidianText(node.value);
      if (parts.length < 1 || parts.every(part => part.kind === 'text')) return;
      const children = parts.map(part => {
        if (part.kind === 'text') return { type: 'text', value: part.value };
        if (part.kind === 'embed') return {
          type: 'image',
          url: `/${part.raw.replace(/^\//, '')}`,
          alt: part.raw.split('/').at(-1)
        };
        const resolved = resolveWikiLink(activeRegistry!, file.path || file.history?.[0] || '', part.raw);
        return resolved.unresolved
          ? { type: 'text', value: resolved.label }
          : { type: 'link', url: resolved.url, children: [{ type: 'text', value: resolved.label }] };
      });
      parent.children.splice(index, 1, ...children);
    });
    visit(tree, 'blockquote', (node: any) => {
      const firstText = node.children?.[0]?.children?.[0];
      if (firstText?.type !== 'text') return;
      const marker = firstText.value.match(/^\[!([a-z-]+)\](?:\s+(.*))?$/i);
      if (!marker) return;
      firstText.value = firstText.value.replace(/^\[![a-z-]+\]\s*/i, '');
      node.data = {
        hName: 'aside',
        hProperties: { className: ['callout', `callout-${marker[1].toLowerCase()}`] }
      };
    });
    visit(tree, 'code', (node: any) => {
      if (node.lang !== 'mermaid') return;
      node.data = { hName: 'div', hProperties: { className: ['mermaid'] } };
    });
  };
}
