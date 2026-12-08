import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';
import { atlasConfig } from '../../atlas.config.mjs';
import { contentPatterns } from './lib/content-policy';

const dateString = z.union([z.string(), z.date()])
  .transform(value => value instanceof Date ? value.toISOString().slice(0, 10) : value)
  .optional();

const notes = defineCollection({
  loader: glob({ pattern: contentPatterns(atlasConfig), base: atlasConfig.vaultUrl }),
  schema: z.looseObject({
    uid: z.string().optional(),
    title: z.string().optional(),
    type: z.string().optional(),
    domain: z.string().optional(),
    stack: z.string().optional(),
    topic: z.string().optional(),
    status: z.string().optional(),
    created: dateString,
    updated: dateString,
    source: z.array(z.string()).optional(),
    related: z.array(z.string()).optional(),
    covers: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional()
  })
});

export const collections = { notes };
