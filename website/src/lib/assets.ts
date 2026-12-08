import path from 'node:path';
import { copyFile, mkdir, realpath } from 'node:fs/promises';
import type { NoteEntry } from './types';

const assetExtension = '(?:png|jpe?g|gif|svg|webp|avif|pdf)';

export function normalizeAssetReference(reference: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(reference.trim().replace(/^<|>$/g, ''));
  } catch {
    return undefined;
  }
  const normalized = decoded.replace(/^\//, '');
  return normalized.startsWith('assets/') ? normalized : undefined;
}

export function collectAssetReferences(markdown: string): string[] {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  const embeds = [...withoutCode.matchAll(new RegExp(`!\\[\\[([^\\]]+\\.${assetExtension})\\]\\]`, 'gi'))]
    .map(match => match[1]);
  const images = [...withoutCode.matchAll(new RegExp(`!\\[[^\\]]*\\]\\(([^)]+\\.${assetExtension})\\)`, 'gi'))]
    .map(match => match[1]);
  return [...new Set([...embeds, ...images]
    .map(normalizeAssetReference)
    .filter((asset): asset is string => Boolean(asset)))];
}

function isInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

export async function copyReferencedAssets(vaultRoot: string, notes: NoteEntry[], outDir: string): Promise<string[]> {
  const assetsRoot = path.resolve(vaultRoot, 'assets');
  const outputRoot = path.resolve(outDir);
  const copied = new Set<string>();
  for (const note of notes) {
    for (const asset of collectAssetReferences(note.body ?? '')) {
      if (copied.has(asset)) continue;
      const source = path.resolve(vaultRoot, asset);
      const target = path.resolve(outputRoot, asset);
      if (!isInside(assetsRoot, source)) throw new Error(`非法附件路径：${note.id} -> ${asset}`);
      if (!isInside(outputRoot, target)) throw new Error(`非法输出路径：${note.id} -> ${asset}`);
      try {
        const [realAssetsRoot, realSource] = await Promise.all([realpath(assetsRoot), realpath(source)]);
        if (!isInside(realAssetsRoot, realSource)) throw new Error(`非法附件路径：${note.id} -> ${asset}`);
        await mkdir(path.dirname(target), { recursive: true });
        await copyFile(realSource, target);
        copied.add(asset);
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('非法附件路径')) throw error;
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          console.warn(`${note.id}：附件不存在，已跳过 ${asset}`);
          continue;
        }
        throw error;
      }
    }
  }
  return [...copied];
}
