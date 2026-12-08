import { libraryUrl } from './url';
import type { NoteRecord, NoteRegistry } from './types';

export type GraphNodeKind = 'note' | 'directory';
export type GraphLinkKind = 'directory' | 'related' | 'covers' | 'body';

export interface GraphNode {
  id: string;
  title: string;
  kind: GraphNodeKind;
  url: string;
  group: string;
  noteType?: string;
}

export interface GraphLink {
  source: string;
  target: string;
  kind: GraphLinkKind;
}

export interface GraphModel {
  nodes: GraphNode[];
  links: GraphLink[];
}

const noteId = (note: NoteRecord) => `note:${note.uid ?? note.relativePath}`;
const linkTitle = (raw: string) => raw.replace(/^\[\[|\]\]$/g, '').split('|')[0].split('#')[0].trim();

export function buildGraph(registry: NoteRegistry): GraphModel {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const directories = new Set<string>();
  const edgeKeys = new Set<string>();
  const addLink = (source: string, target: string, kind: GraphLinkKind) => {
    if (source === target) return;
    const key = `${source}\0${target}\0${kind}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    links.push({ source, target, kind });
  };

  for (const note of registry.notes) {
    const parts = note.relativePath.split('/').slice(0, -1);
    parts.forEach((_, index) => directories.add(parts.slice(0, index + 1).join('/')));
    nodes.push({
      id: noteId(note),
      title: note.title,
      kind: 'note',
      url: note.url,
      group: parts[0] ?? note.data.domain ?? '未分组',
      noteType: note.data.type
    });
    const parent = parts.join('/');
    if (parent) addLink(`dir:${parent}`, noteId(note), 'directory');

    const body = (note.body ?? '').replace(/```[\s\S]*?```/g, '');
    const bodyLinks = [...body.matchAll(/(?<!!)\[\[([^\]\n]+)\]\]/g)].map(match => `[[${match[1]}]]`);
    const semantic = [
      ...(note.data.related ?? []).map(raw => ({ raw, kind: 'related' as const })),
      ...(note.data.covers ?? []).map(raw => ({ raw, kind: 'covers' as const }))
    ];
    const candidates = [...semantic, ...bodyLinks.map(raw => ({ raw, kind: 'body' as const }))];
    for (const { raw, kind } of candidates) {
      const target = registry.byTitle.get(linkTitle(raw));
      if (target) addLink(noteId(note), noteId(target), kind);
    }
  }

  for (const path of directories) {
    const parts = path.split('/');
    nodes.push({
      id: `dir:${path}`,
      title: parts.at(-1) ?? path,
      kind: 'directory',
      url: libraryUrl(path, '/'),
      group: parts[0]
    });
    if (parts.length > 1) addLink(`dir:${parts.slice(0, -1).join('/')}`, `dir:${path}`, 'directory');
  }
  return { nodes, links };
}
