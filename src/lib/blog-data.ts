import { getCollection, type CollectionEntry } from 'astro:content';
import { getEmDashCollection, getEmDashEntry, type ContentEntry } from 'emdash';

const DEFAULT_AUTHOR = 'TMI AI Expert';
const DEFAULT_AUTHOR_ROLE = 'AI Consultant';
const DEFAULT_CATEGORY = 'AI Insight';
const DEFAULT_CTA_TITLE = 'Ready to apply AI in your business?';
const DEFAULT_CTA_DESCRIPTION = 'Book a consultation with TMI to design your practical AI roadmap.';
const DEFAULT_CTA_BUTTON = 'Contact us';

const EMDASH_COLLECTION = process.env.EMDASH_POST_COLLECTION ?? 'posts';

const CASE_STUDY_SLUG_TO_PATH: Record<string, string> = {
	'integrate-ai-in-recruitment-seo': '/case-study/integrate-ai-in-recruitment-seo',
	'integrate-ai-in-recruitment-cta': '/case-study/integrate-ai-in-recruitment-cta',
};

type MarkdownEntry = CollectionEntry<'blog'>;

export type BlogPostSource = 'emdash' | 'markdown';
export type BlogPostCtaVariant = 'newsletter' | 'contact';

export interface BlogPost {
	id: string;
	slug: string;
	title: string;
	summary: string;
	date: string;
	publishedAtTimestamp: number;
	cover?: string;
	author: string;
	authorRole: string;
	category: string;
	ctaTitle: string;
	ctaDescription: string;
	ctaButton: string;
	ctaVariant: BlogPostCtaVariant;
	source: BlogPostSource;
	markdownEntry?: MarkdownEntry;
	emdashContent?: unknown;
}

const toMarkdownSlug = (post: MarkdownEntry) => post.id.replace(/\.md$/, '');

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

const pickString = (record: Record<string, unknown>, key: string): string | undefined => {
	const value = record[key];
	return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
};

const parseDateToTimestamp = (value: string): number => {
	const timestamp = new Date(value).getTime();
	return Number.isNaN(timestamp) ? 0 : timestamp;
};

const toTimestamp = (value: unknown): number => {
	if (value instanceof Date) {
		return value.getTime();
	}

	if (typeof value === 'string' && value.trim().length > 0) {
		const timestamp = new Date(value).getTime();
		return Number.isNaN(timestamp) ? 0 : timestamp;
	}

	return 0;
};

const toReadableDate = (value: unknown): string => {
	if (value instanceof Date) {
		return value.toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}

	if (typeof value === 'string' && value.trim().length > 0) {
		const timestamp = new Date(value).getTime();
		if (Number.isNaN(timestamp)) {
			return value;
		}

		return new Date(timestamp).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}

	return new Date().toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	});
};

const mediaToUrl = (value: unknown): string | undefined => {
	if (typeof value === 'string' && value.trim().length > 0) {
		return value;
	}

	if (!isRecord(value)) {
		return undefined;
	}

	const directSrc = pickString(value, 'src');
	if (directSrc) {
		return directSrc;
	}

	const id = pickString(value, 'id');
	const meta = value.meta;
	if (isRecord(meta)) {
		const storageKey = pickString(meta, 'storageKey');
		if (storageKey) {
			return `/_emdash/api/media/file/${storageKey}`;
		}
	}

	if (id) {
		return `/_emdash/api/media/file/${id}`;
	}

	return undefined;
};

const getAuthorFromByline = (data: Record<string, unknown>): string | undefined => {
	const byline = data.byline;
	if (isRecord(byline)) {
		return pickString(byline, 'displayName');
	}

	const bylines = data.bylines;
	if (Array.isArray(bylines) && bylines.length > 0 && isRecord(bylines[0])) {
		const firstCredit = bylines[0];
		const creditByline = firstCredit.byline;
		if (isRecord(creditByline)) {
			return pickString(creditByline, 'displayName');
		}
	}

	return undefined;
};

const getAuthorRoleFromByline = (data: Record<string, unknown>): string | undefined => {
	const bylines = data.bylines;
	if (Array.isArray(bylines) && bylines.length > 0 && isRecord(bylines[0])) {
		return pickString(bylines[0], 'roleLabel');
	}

	return undefined;
};

const toCtaVariant = (value: string | undefined, slug: string): BlogPostCtaVariant => {
	if (value === 'newsletter' || value === 'contact') {
		return value;
	}

	return slug === 'integrate-ai-in-recruitment-seo' ? 'newsletter' : 'contact';
};

const mapEmDashEntry = (entry: ContentEntry<Record<string, unknown>>): BlogPost => {
	const data = isRecord(entry.data) ? entry.data : {};
	const slug = pickString(data, 'slug') ?? entry.id;
	const rawDate = data.publishedAt ?? data.published_at ?? data.date ?? data.updatedAt;

	return {
		id: entry.id,
		slug,
		title: pickString(data, 'title') ?? 'Untitled post',
		summary: pickString(data, 'summary') ?? pickString(data, 'excerpt') ?? 'No summary available yet.',
		date: toReadableDate(rawDate),
		publishedAtTimestamp: toTimestamp(rawDate),
		cover: mediaToUrl(data.featured_image ?? data.cover),
		author: getAuthorFromByline(data) ?? pickString(data, 'author') ?? DEFAULT_AUTHOR,
		authorRole: getAuthorRoleFromByline(data) ?? pickString(data, 'authorRole') ?? DEFAULT_AUTHOR_ROLE,
		category: pickString(data, 'category') ?? DEFAULT_CATEGORY,
		ctaTitle: pickString(data, 'ctaTitle') ?? DEFAULT_CTA_TITLE,
		ctaDescription: pickString(data, 'ctaDescription') ?? DEFAULT_CTA_DESCRIPTION,
		ctaButton: pickString(data, 'ctaButton') ?? DEFAULT_CTA_BUTTON,
		ctaVariant: toCtaVariant(pickString(data, 'ctaVariant'), slug),
		source: 'emdash',
		emdashContent: data.content,
	};
};

const mapMarkdownEntry = (entry: MarkdownEntry): BlogPost => ({
	id: entry.id,
	slug: toMarkdownSlug(entry),
	title: entry.data.title,
	summary: entry.data.summary,
	date: entry.data.date,
	publishedAtTimestamp: parseDateToTimestamp(entry.data.date),
	cover: entry.data.cover,
	author: entry.data.author,
	authorRole: entry.data.authorRole,
	category: entry.data.category,
	ctaTitle: entry.data.ctaTitle,
	ctaDescription: entry.data.ctaDescription,
	ctaButton: entry.data.ctaButton,
	ctaVariant: toCtaVariant(undefined, toMarkdownSlug(entry)),
	source: 'markdown',
	markdownEntry: entry,
});

const sortByDateDesc = (posts: BlogPost[]): BlogPost[] =>
	posts.toSorted((a, b) => b.publishedAtTimestamp - a.publishedAtTimestamp);

const getEmDashPosts = async (): Promise<BlogPost[]> => {
	try {
		const { entries, error } = await getEmDashCollection(EMDASH_COLLECTION);
		if (error || entries.length === 0) {
			if (error) {
				console.warn('[blog-data] Emdash collection error:', error.message);
			}
			return [];
		}

		const mapped = entries.map((entry) => mapEmDashEntry(entry));
		return sortByDateDesc(mapped);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.warn('[blog-data] Failed to load Emdash posts:', message);
		return [];
	}
};

const getMarkdownPosts = async (): Promise<BlogPost[]> => {
	const entries = await getCollection('blog');
	return sortByDateDesc(entries.map(mapMarkdownEntry));
};

const getEmDashPostBySlug = async (slug: string): Promise<BlogPost | null> => {
	try {
		const { entry, error } = await getEmDashEntry(EMDASH_COLLECTION, slug);
		if (error || !entry) {
			if (error) {
				console.warn('[blog-data] Emdash entry error:', error.message);
			}
			return null;
		}

		return mapEmDashEntry(entry);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.warn('[blog-data] Failed to load Emdash post by slug:', message);
		return null;
	}
};

export const getBlogPosts = async (): Promise<BlogPost[]> => {
	const emdashPosts = await getEmDashPosts();
	const markdownPosts = await getMarkdownPosts();

	if (emdashPosts.length === 0) {
		return markdownPosts;
	}

	const merged = new Map<string, BlogPost>();
	for (const post of markdownPosts) {
		merged.set(post.slug, post);
	}

	for (const post of emdashPosts) {
		merged.set(post.slug, post);
	}

	return sortByDateDesc([...merged.values()]);
};

export const getBlogPostBySlug = async (slug: string): Promise<BlogPost | null> => {
	const emdashPost = await getEmDashPostBySlug(slug);
	if (emdashPost) {
		return emdashPost;
	}

	const markdownPosts = await getMarkdownPosts();
	return markdownPosts.find((post) => post.slug === slug) ?? null;
};

export const getRelatedBlogPosts = async (slug: string, limit = 3): Promise<BlogPost[]> => {
	const posts = await getBlogPosts();
	return posts.filter((post) => post.slug !== slug).slice(0, limit);
};

export const getCaseStudyPathBySlug = (slug: string): string | null => CASE_STUDY_SLUG_TO_PATH[slug] ?? null;

export const getPostHrefBySlug = (slug: string): string => getCaseStudyPathBySlug(slug) ?? `/blog/${slug}`;
