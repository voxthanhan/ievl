import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { defineCollection, defineConfig, s } from 'velite';

const key = s.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const lessons = defineCollection({
  name: 'Lesson',
  pattern: '**/*.mdx',
  schema: s.object({
    title: s.string(),
    slug: s.slug('lessons'),
    moduleCode: s.string(),
    moduleTitle: s.string(),
    lessonCode: s.string(),
    section: s.string(),
    summary: s.string(),
    status: s.enum(['preview', 'approved']).default('preview'),
    source: s.object({
      file: s.string(),
      originalFile: s.string().optional(),
      section: s.string(),
      localOnly: s.boolean().default(false),
      tables: s.number().int().nonnegative().optional(),
    }),
    figures: s.array(s.object({
      id: key,
      src: s.string().startsWith('/images/lessons/'),
      title: s.string(),
      label: s.string(),
      alt: s.string(),
      note: s.string(),
    })).default([]),
    presentation: s.array(s.object({
      id: key,
      section: s.string(),
      title: s.string(),
      points: s.array(s.string()).min(1).max(4),
      figure: key.optional(),
      question: s.object({ prompt: s.string(), answer: s.string() }).optional(),
    })).default([]),
    toc: s.toc(),
    body: s.mdx(),
  }),
});

export default defineConfig({
  root: 'content',
  collections: { lessons },
  mdx: {
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [rehypeSlug, rehypeKatex],
  },
});
