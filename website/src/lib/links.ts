import type { NoteRegistry } from './types';

export function resolveWikiLink(
  registry: NoteRegistry,
  source: string,
  raw: string,
  strict = process.env.ATLAS_STRICT_LINKS === '1'
) {
  const [targetWithHeading, alias] = raw.split('|');
  const [target, heading] = targetWithHeading.split('#');
  const note = registry.byTitle.get(target.trim());
  if (!note) {
    const message = `${source}：失效双链 [[${raw}]]`;
    if (strict) throw new Error(message);
    registry.warnings.push(message);
    return { url: '', label: alias || target, unresolved: true };
  }
  return {
    url: `${note.url}${heading ? `#${heading}` : ''}`,
    label: alias || target,
    unresolved: false
  };
}
