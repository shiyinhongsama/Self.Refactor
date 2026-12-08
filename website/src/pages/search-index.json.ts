import { getCollection } from 'astro:content';
import { buildRegistry } from '../lib/registry';
import { withBase } from '../lib/url';
import type { SearchDocument } from '../scripts/search';

export const prerender = true;

function plainText(markdown = ''): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[\[([^\]]+)\]\]/g, (_, label: string) => label.split('|').at(-1)?.split('#')[0] ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^[#>\s-]+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET() {
  const entries = await getCollection('notes', ({ data }) => data.status !== 'archived');
  const registry = buildRegistry(entries);
  const documents: SearchDocument[] = registry.notes.map(note => ({
    title: note.title,
    url: withBase(note.url),
    text: plainText(note.body),
    tags: note.data.tags ?? []
  }));
  return new Response(JSON.stringify(documents), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}
