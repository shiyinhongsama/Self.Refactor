import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkGfm from 'remark-gfm';
import { atlasConfig } from './atlas.config.mjs';

export default defineConfig({
  srcDir: './website/src',
  outDir: './dist',
  publicDir: './website/public',
  output: 'static',
  site: atlasConfig.site,
  base: atlasConfig.base,
  integrations: [sitemap()],
  markdown: {
    remarkPlugins: [remarkGfm],
    syntaxHighlight: 'shiki',
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' }
    }
  },
  build: { concurrency: 1 }
});
