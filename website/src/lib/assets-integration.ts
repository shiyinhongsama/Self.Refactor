import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import fg from 'fast-glob';
import matter from 'gray-matter';
import sirv from 'sirv';
import { atlasConfig } from '../../../atlas.config.mjs';
import { copyReferencedAssets } from './assets';
import { contentPatterns } from './content-policy';
import type { NoteEntry } from './types';

export function atlasAssets(): AstroIntegration {
  const assetRoute = `${`/${atlasConfig.base}`.replace(/\/+/g, '/').replace(/\/$/, '')}/assets`;
  return {
    name: 'atlas-assets',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(assetRoute, sirv(path.resolve(atlasConfig.vaultRoot, 'assets'), {
          dev: false,
          etag: true,
          maxAge: 3600
        }));
      },
      'astro:build:done': async ({ dir }) => {
        const files = await fg(contentPatterns(atlasConfig), {
          cwd: atlasConfig.vaultRoot,
          onlyFiles: true,
          dot: false
        });
        const notes: NoteEntry[] = [];
        for (const id of files.sort()) {
          const parsed = matter(await readFile(path.resolve(atlasConfig.vaultRoot, id), 'utf8'));
          if (parsed.data.status === 'archived') continue;
          notes.push({ id, body: parsed.content, data: parsed.data });
        }
        const copied = await copyReferencedAssets(atlasConfig.vaultRoot, notes, fileURLToPath(dir));
        if (copied.length) console.info(`[atlas-assets] 已复制 ${copied.length} 个被引用附件`);
      }
    }
  };
}
