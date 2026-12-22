import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.object({ en: z.string().min(1), de: z.string().min(1), fa: z.string().min(1) });
const list = z.object({ en: z.array(z.string()), de: z.array(z.string()), fa: z.array(z.string()) });
const month = z.string().regex(/^\d{4}(-\d{2})?$/, 'Use "YYYY-MM" or "YYYY"');

const education = defineCollection({
  loader: file('src/content/education.yaml'),
  schema: z.object({
    start: month,
    end: month.nullable(),
    status: z.enum(['current', 'completed', 'not-completed']),
    url: z.string().nullable(),
    grade: z.string().nullable(),
    institution: text,
    location: text,
    degree: text,
    summary: text.nullable(),
    focus: list,
  }),
});

export const collections = { education };