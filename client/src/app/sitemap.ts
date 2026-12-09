import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { BLOG_POSTS } from '@/lib/blog';

const SITE_LAST_MODIFIED = '2026-12-08T00:00:00.000Z';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '/', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/features', changeFrequency: 'monthly', priority: 0.9 },
    { path: '/how-it-works', changeFrequency: 'monthly', priority: 0.9 },
    { path: '/solutions', changeFrequency: 'monthly', priority: 0.85 },
    { path: '/faq', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/blog', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.7 },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPages.map((entry) => ({
    url: absoluteUrl(entry.path),
    lastModified: SITE_LAST_MODIFIED,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));

  const blogEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: post.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  // Note: Authenticated application routes (/app) and API routes are intentionally excluded.
  return [...staticEntries, ...blogEntries];
}
