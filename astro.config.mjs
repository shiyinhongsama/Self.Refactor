import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import rehypeSanitize from 'rehype-sanitize';
import { atlasConfig } from './atlas.config.mjs';
import { atlasAssets } from './website/src/lib/assets-integration.ts';
import { remarkObsidian } from './website/src/lib/remark-obsidian.ts';
import { rehypeExternalLinks, sanitizeSchema } from './website/src/lib/sanitize.ts';

export default defineConfig({
  srcDir: './website/src',
  outDir: './dist',
  publicDir: './website/public',
  output: 'static',
  site: atlasConfig.site,
  base: atlasConfig.base,
  integrations: [sitemap(), atlasAssets()],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkObsidian],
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
