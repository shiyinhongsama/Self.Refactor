import type { NoteEntry, NoteRecord, NoteRegistry } from './types';

const clean = (value: string) => value.replace(/\0/g, '');
const sourcePath = (entry: NoteEntry) => (entry.filePath ?? entry.id).replaceAll('\\', '/').replace(/\.md$/i, '');
const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

export function noteRouteId(note: NoteRecord): string {
  return note.uid ?? `_by-path/${sourcePath(note)}`;
}

export function noteUrl(note: NoteRecord): string {
  const id = note.uid ? encodeURIComponent(note.uid) : encodePath(noteRouteId(note));
  return `/notes/${id}/`;
}

export function buildRegistry(entries: NoteEntry[]): NoteRegistry {
  const notes: NoteRecord[] = entries.map(entry => {
    const relativePath = entry.id.replaceAll('\\', '/');
    const record = {
      ...entry,
      title: clean(String(entry.data.title ?? sourcePath(entry).split('/').at(-1))),
      uid: entry.data.uid ? clean(String(entry.data.uid)) : undefined,
      relativePath,
      outgoing: [],
      backlinks: [],
      url: ''
    } as NoteRecord;
    record.url = noteUrl(record);
    return record;
  });
  const registry: NoteRegistry = {
    notes,
    byTitle: new Map(),
    byUid: new Map(),
    byPath: new Map(),
    warnings: []
  };
  for (const note of notes) {
    if (!note.uid) registry.warnings.push(`${note.relativePath}：缺少 uid，使用路径 URL`);
    if (registry.byTitle.has(note.title)) throw new Error(`标题不唯一：${note.title}`);
    if (note.uid && registry.byUid.has(note.uid)) {
      const other = registry.byUid.get(note.uid)!;
      throw new Error(`uid 冲突 ${note.uid}：${other.relativePath} / ${note.relativePath}`);
    }
    registry.byTitle.set(note.title, note);
    registry.byPath.set(note.relativePath, note);
    if (note.uid) registry.byUid.set(note.uid, note);
  }
  for (const note of notes) {
    const links = [...(note.data.related ?? []), ...(note.data.covers ?? [])];
    note.outgoing = [...new Set(links)];
    for (const raw of note.outgoing) {
      const title = raw.replace(/^\[\[|\]\]$/g, '').split('|')[0].split('#')[0];
      registry.byTitle.get(title)?.backlinks.push(note.relativePath);
    }
  }
  return registry;
}
