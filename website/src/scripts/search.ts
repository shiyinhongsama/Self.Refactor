export interface SearchDocument {
  title: string;
  url: string;
  text: string;
  tags: string[];
}

export interface SearchResult extends SearchDocument {
  score: number;
  excerpt: string;
}

function makeExcerpt(text: string, query: string): string {
  const index = text.toLocaleLowerCase().indexOf(query);
  if (index < 0) return text.slice(0, 120);
  const start = Math.max(0, index - 42);
  const end = Math.min(text.length, index + query.length + 78);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}

export function fallbackSearch(notes: SearchDocument[], query: string): SearchResult[] {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return [];
  return notes
    .filter(note => `${note.title} ${note.text} ${note.tags.join(' ')}`.toLocaleLowerCase().includes(q))
    .map(note => ({
      ...note,
      score: note.title.toLocaleLowerCase().includes(q) ? 2 : 1,
      excerpt: makeExcerpt(note.text, q)
    }))
    .sort((a, b) => b.score - a.score);
}
