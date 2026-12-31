export interface AtlasConfig {
  include: string[];
  exclude: string[];
}

export function contentPatterns(config: AtlasConfig): string[] {
  return [...config.include, ...config.exclude.map(pattern => `!${pattern}`)];
}

export function isPublishablePath(path: string, status = 'seed'): boolean {
  const normalized = path.replaceAll('\\', '/');
  if (status === 'archived') return false;
  if (/^(?:\.obsidian|website|node_modules|dist)\//.test(normalized)) return false;
  if (/^00-库务\/(?!MOC\/)/.test(normalized)) return false;
  return /^(?:前端|后端|架构与基础设施|AI-Agent|通用工程|源码阅读|项目|面试|00-库务\/MOC)\//.test(normalized)
    && normalized.endsWith('.md')
    && !normalized.split('/').some(part => part === '归档' || part.startsWith('.'));
}
