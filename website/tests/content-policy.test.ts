import { describe, expect, it } from 'vitest';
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

  it('adds negated patterns after include patterns', () => {
    const patterns = contentPatterns({ include, exclude: ['**/归档/**'] });
    expect(patterns).toEqual([...include, '!**/归档/**']);
  });
});
