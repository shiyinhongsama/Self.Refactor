import { existsSync } from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { atlasConfig } from '../../../atlas.config.mjs';
import { normalizeAssetReference } from './assets';
import { resolveWikiLink } from './links';
import { buildRegistry } from './registry';
import { withBase } from './url';
import type { NoteEntry } from './types';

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

function missingAsset(raw: string, source: string) {
  console.warn(`${source}：附件不存在或不在 assets/ 发布目录内 ${raw}`);
  return {
    type: 'text',
    value: `附件不可用：${raw}`,
    data: {
      hName: 'span',
      hProperties: {
        className: ['unresolved-link', 'missing-asset'],
        role: 'img',
        ariaLabel: `附件不可用：${raw}`
      }
    }
  };
}

function assetNode(raw: string, alt: string, source: string) {
  const asset = normalizeAssetReference(raw);
  if (!asset) return undefined;
  const assetsRoot = path.resolve(atlasConfig.vaultRoot, 'assets');
  const sourcePath = path.resolve(atlasConfig.vaultRoot, asset);
  const relative = path.relative(assetsRoot, sourcePath);
  const inside = relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
  if (!inside || !existsSync(sourcePath)) return missingAsset(raw, source);
  return { type: 'image', url: withBase(`/${asset}`, atlasConfig.base), alt: alt || asset.split('/').at(-1) };
}

export function remarkObsidian({ targets, strict }: { targets: NoteEntry[]; strict?: boolean }) {
  const registry = buildRegistry(targets);
  return (tree: any, file: any) => {
    if (file.data?.astro?.frontmatter?.status === 'archived') return;
    const source = file.path || file.history?.[0] || '';
    visit(tree, 'text', (node: any, index: number | undefined, parent: any) => {
      if (!parent || index === undefined || parent.type === 'link' || parent.type === 'linkReference') return;
      const parts = splitObsidianText(node.value);
      if (parts.length < 1 || parts.every(part => part.kind === 'text')) return;
      const children = parts.map(part => {
        if (part.kind === 'text') return { type: 'text', value: part.value };
        if (part.kind === 'embed') {
          return assetNode(part.raw, part.raw.split('/').at(-1) ?? '', source)
            ?? missingAsset(part.raw, source);
        }
        const resolved = resolveWikiLink(registry, source, part.raw, strict);
        return resolved.unresolved
          ? {
              type: 'text',
              value: resolved.label,
              data: { hName: 'span', hProperties: { className: ['unresolved-link'] } }
            }
          : { type: 'link', url: withBase(resolved.url, atlasConfig.base), children: [{ type: 'text', value: resolved.label }] };
      });
      parent.children.splice(index, 1, ...children);
    });
    visit(tree, 'image', (node: any, index: number | undefined, parent: any) => {
      if (!parent || index === undefined) return;
      const transformed = assetNode(node.url, node.alt ?? '', source);
      if (transformed) parent.children.splice(index, 1, transformed);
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
