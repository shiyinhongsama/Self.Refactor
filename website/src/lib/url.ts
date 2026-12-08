export function withBase(path: string, base = import.meta.env.BASE_URL): string {
  const prefix = `/${base}`.replace(/\/+/g, '/').replace(/\/$/, '');
  return `${prefix}${path.startsWith('/') ? path : `/${path}`}`;
}

export function libraryUrl(path: string, base = import.meta.env.BASE_URL): string {
  const route = path.split('/').map(segment => encodeURIComponent(segment.toLowerCase())).join('/');
  return withBase(`/library/${route}/`, base);
}
