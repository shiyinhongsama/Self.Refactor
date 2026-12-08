export interface NoteEntry {
  id: string;
  body?: string;
  filePath?: string;
  data: Record<string, unknown> & {
    uid?: string;
    title?: string;
    status?: string;
    related?: string[];
    covers?: string[];
    domain?: string;
    stack?: string;
    topic?: string;
    type?: string;
    tags?: string[];
    created?: string;
    updated?: string;
  };
}

export interface NoteRecord extends NoteEntry {
  title: string;
  relativePath: string;
  uid?: string;
  url: string;
  outgoing: string[];
  backlinks: string[];
}

export interface NoteRegistry {
  notes: NoteRecord[];
  byTitle: Map<string, NoteRecord>;
  byUid: Map<string, NoteRecord>;
  byPath: Map<string, NoteRecord>;
  warnings: string[];
}
