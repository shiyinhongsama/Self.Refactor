import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectAssetReferences, copyReferencedAssets } from '../src/lib/assets';
import type { NoteEntry } from '../src/lib/types';

const vaultRoot = fileURLToPath(new URL('./fixtures/vault/', import.meta.url));
const temporaryDirectories: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(temporaryDirectories.splice(0).map(directory => rm(directory, { recursive: true, force: true })));
});

async function outputDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'atlas-assets-'));
  temporaryDirectories.push(directory);
  return directory;
}

function note(body: string): NoteEntry {
  return { id: '项目/附件测试.md', body, data: { title: '附件测试' } };
}

describe('published assets', () => {
  it('collects body assets, decodes URLs, deduplicates and ignores fenced code', () => {
    const source = [
      '![[assets/public.png]]',
      '![示意图](assets/public%20copy.png)',
      '![[assets/public%20copy.png]]',
      '![外部图片](https://example.com/external.png)',
      '```md',
      '![[assets/private.png]]',
      '```'
    ].join('\n');
    expect(collectAssetReferences(source)).toEqual(['assets/public.png', 'assets/public copy.png']);
  });

  it('copies only referenced files from the vault assets directory', async () => {
    const outDir = await outputDirectory();
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const copied = await copyReferencedAssets(vaultRoot, [note([
      '![[assets/public.png]]',
      '![[assets/missing.png]]',
      '```md',
      '![[assets/private.png]]',
      '```'
    ].join('\n'))], outDir);

    expect(copied).toEqual(['assets/public.png']);
    expect(existsSync(path.join(outDir, 'assets/public.png'))).toBe(true);
    expect(existsSync(path.join(outDir, 'assets/private.png'))).toBe(false);
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('项目/附件测试.md'));
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('assets/missing.png'));
  });

  it('rejects traversal outside the source assets directory', async () => {
    const outDir = await outputDirectory();
    await expect(copyReferencedAssets(vaultRoot, [note('![[assets/../private.png]]')], outDir))
      .rejects.toThrow('非法附件路径');
  });
});
