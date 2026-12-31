import { fileURLToPath } from 'node:url';

export const atlasConfig = {
  vaultUrl: new URL('.', import.meta.url).href,
  vaultRoot: fileURLToPath(new URL('.', import.meta.url)),
  include: [
    '前端/**/*.md',
    '后端/**/*.md',
    '架构与基础设施/**/*.md',
    'AI-Agent/**/*.md',
    '通用工程/**/*.md',
    '源码阅读/**/*.md',
    '项目/**/*.md',
    '面试/**/*.md',
    '00-库务/MOC/**/*.md'
  ],
  exclude: [
    '**/归档/**',
    '00-库务/日记/**',
    '.obsidian/**',
    'website/**',
    'node_modules/**',
    'dist/**',
    '**/.*/**'
  ],
  site: process.env.ATLAS_SITE || 'http://localhost:7100',
  base: process.env.ATLAS_BASE || '/',
  title: 'Self.Refactor',
  description: '记录理解，连接知识，定期回看。'
};
