import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { atlasConfig } from './atlas.config.mjs';
import { remarkObsidian } from './website/src/lib/remark-obsidian.ts';

export default defineConfig({
  srcDir: './website/src',
  outDir: './dist',
  publicDir: './website/public',
  output: 'static',
  site: atlasConfig.site,
  base: atlasConfig.base,
  integrations: [sitemap()],
  markdown: {
    processor: unified({ remarkPlugins: [remarkObsidian], gfm: true }),
    syntaxHighlight: 'shiki',
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      langAlias: { gitignore: 'plaintext', dockerignore: 'plaintext' }
    }
  },
  build: { concurrency: 1 }
});
