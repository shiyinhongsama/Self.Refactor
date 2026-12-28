import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import rehypeSanitize from 'rehype-sanitize';
import { atlasConfig } from './atlas.config.mjs';
import { atlasAssets, readPublishedNotes } from './website/src/lib/assets-integration.ts';
import { remarkObsidian } from './website/src/lib/remark-obsidian.ts';
import { rehypeExternalLinks, sanitizeSchema } from './website/src/lib/sanitize.ts';

// 内容同步早于路由生成；让链接目标和严格模式一同参与 Markdown 缓存失效。
const notes = await readPublishedNotes();
const targets = notes.map(({ id, data: { title, uid } }) => ({ id, data: { title, uid } }));

export default defineConfig({
  srcDir: './website/src',
  outDir: './dist',
  publicDir: './website/public',
  output: 'static',
  site: atlasConfig.site,
  base: atlasConfig.base,
  integrations: [sitemap(), atlasAssets(notes)],
  markdown: {
    processor: unified({
      remarkPlugins: [[remarkObsidian, { targets, strict: process.env.ATLAS_STRICT_LINKS === '1' }]],
      rehypePlugins: [rehypeExternalLinks, [rehypeSanitize, sanitizeSchema]],
      gfm: true
    }),
    syntaxHighlight: 'shiki',
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      langAlias: { gitignore: 'plaintext', dockerignore: 'plaintext' }
    }
  },
  build: { concurrency: 1 }
});
