import { getCollection } from 'astro:content';
import { buildGraph } from '../lib/graph';
import { buildRegistry } from '../lib/registry';

export const prerender = true;

export async function GET() {
  const entries = await getCollection('notes', ({ data }) => data.status !== 'archived');
  const graph = buildGraph(buildRegistry(entries));
  return new Response(JSON.stringify(graph), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}
