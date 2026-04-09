import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
	schema: z.object({
		title: z.string(),
		summary: z.string(),
		date: z.string(),
		cover: z.string(),
		author: z.string(),
		authorRole: z.string(),
		category: z.string(),
		ctaTitle: z.string(),
		ctaDescription: z.string(),
		ctaButton: z.string(),
	}),
});

export const collections = { blog };
