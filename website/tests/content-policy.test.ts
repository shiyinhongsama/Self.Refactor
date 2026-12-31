import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasConfig } from '../../atlas.config.mjs';
import { contentPatterns, isPublishablePath } from '../src/lib/content-policy';

const include = ['后端/**/*.md', '项目/**/*.md', '00-库务/MOC/**/*.md'];

describe('content policy', () => {
  it('allows public knowledge and rejects private or generated paths', () => {
    expect(isPublishablePath('后端/Java/Java基础/A.md')).toBe(true);
    expect(isPublishablePath('00-库务/日记/2026-12-08.md')).toBe(false);
    expect(isPublishablePath('归档/A.md', 'archived')).toBe(false);
    expect(isPublishablePath('项目/A.md', 'archived')).toBe(false);
    expect(isPublishablePath('website/src/pages/A.md')).toBe(false);
  });

  it('allows source readings without exposing archived notes or templates', () => {
    const path = '源码阅读/Java/JDK/示例.md';
    expect(isPublishablePath(path)).toBe(true);
    expect(isPublishablePath(path, 'archived')).toBe(false);
    expect(isPublishablePath('源码阅读/归档/示例.md')).toBe(false);
    expect(isPublishablePath('00-库务/模板/模板-源码阅读.md')).toBe(false);
  });

  it('copies every published content root into the Docker build stage', () => {
    const dockerfile = readFileSync('Dockerfile', 'utf8');
    const build = dockerfile.split('RUN npm run build')[0].split(/\r?\n/);
    for (const pattern of atlasConfig.include) {
      const root = pattern.split('/**/')[0];
      expect(build).toContain(`COPY ${root} ./${root}`);
    }
  });

  it('adds negated patterns after include patterns', () => {
    const patterns = contentPatterns({ include, exclude: ['**/归档/**'] });
    expect(patterns).toEqual([...include, '!**/归档/**']);
  });
});
