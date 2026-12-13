import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// Allow crawlers to fetch /app so they can observe its noindex meta tag and X-Robots-Tag header.
// Disallow API routes only; /app remains excluded from sitemap.xml.
const PRIVATE_PATHS = ['/api/'];

export default function robots(): MetadataRoute.Robots {
  // Distinguish AI search visibility from model training crawlers.
  // Search visibility crawlers stay allowed on public pages by default;
  // model training crawlers can be enabled/disabled independently via ALLOW_AI_TRAINING.
  const allowModelTraining = process.env.ALLOW_AI_TRAINING === 'true';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      {
        // Primary search engines and AI search visibility crawlers
        userAgent: ['Googlebot', 'Bingbot', 'Applebot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot'],
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      {
        // AI model-training crawlers configured independently from search discovery
        userAgent: ['GPTBot', 'CCBot', 'Google-Extended'],
        ...(allowModelTraining
          ? {
              allow: '/',
              disallow: PRIVATE_PATHS,
            }
          : {
              disallow: '/',
            }),
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
