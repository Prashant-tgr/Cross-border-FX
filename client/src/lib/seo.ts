import type { Metadata } from 'next';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.crossboundary.online').replace(/\/$/, '');
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://api.crossboundary.online/api').replace(/\/$/, '');

export const BRAND_NAME = 'Cross-Border FX';
export const SITE_NAME = 'Cross-Border FX Spread & Remittance Router';
export const SITE_DESCRIPTION =
  'B2B cross-border FX routing and spread monitoring software for corporate treasury teams, importers, and finance operations. Compare SWIFT, local clearing rails, and fintech rails with transparent cost auditing.';

export interface MetadataInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  noIndex?: boolean;
}

export function absoluteUrl(path: string): string {
  if (!path || path === '/') return SITE_URL;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildMetadata({
  title,
  description,
  path,
  keywords,
  type = 'website',
  publishedTime,
  modifiedTime,
  authors,
  noIndex = false,
}: MetadataInput): Metadata {
  const url = absoluteUrl(path);

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: url,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
          },
        },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type,
      locale: 'en_US',
      images: [
        {
          url: absoluteUrl('/opengraph-image'),
          width: 1200,
          height: 630,
          alt: 'Cross-Border FX Spread & Remittance Router — B2B Multi-Rail Treasury Software',
        },
      ],
      ...(type === 'article' && publishedTime ? { publishedTime } : {}),
      ...(type === 'article' && modifiedTime ? { modifiedTime } : {}),
      ...(type === 'article' && authors ? { authors } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [
        {
          url: absoluteUrl('/opengraph-image'),
          width: 1200,
          height: 630,
          alt: 'Cross-Border FX Spread & Remittance Router — B2B Multi-Rail Treasury Software',
        },
      ],
    },
  };
}

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: BRAND_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    knowsAbout: [
      'Cross-border B2B payments',
      'Foreign exchange spread monitoring',
      'Multi-rail remittance routing',
      'SWIFT correspondent banking',
      'Local payment clearing rails',
      'Corporate treasury payment operations',
    ],
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    inLanguage: 'en-US',
  };
}

export function softwareApplicationSchema(pageUrl: string = SITE_URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${SITE_URL}/#software`,
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Treasury Management & Cross-Border FX Routing Software',
    operatingSystem: 'Web, iOS, Android',
    url: pageUrl,
    description:
      'B2B treasury software that tracks basis-point FX spreads, compares SWIFT correspondent banking against local clearing and fintech partner rails, locks 120-second routing quotes, manages commercial supplier IBAN/SWIFT details, and audits payment savings.',
    featureList: [
      'Dynamic multi-rail remittance route evaluation (Lowest Cost, Instant Rails, Max Reliability, Balanced)',
      'Multi-rail FX spread matrix comparing SWIFT, local domestic rails, and fintech partner benchmarks',
      '120-second quote lock window for transfer evaluation',
      'Commercial supplier directory with IBAN and SWIFT/BIC routing details',
      'Savings and commercial profit-split audit ledger against Tier-1 SWIFT benchmarks',
      'Role-based corridor and rail configuration console',
    ],
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export interface FaqSchemaItem {
  question: string;
  answer: string;
}

export function faqPageSchema(items: FaqSchemaItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export interface ArticleSchemaInput {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  updatedAt: string;
  authorName: string;
  keywords: string[];
}

export function articleSchema(article: ArticleSchemaInput) {
  const url = absoluteUrl(article.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: {
      '@type': 'Organization',
      name: article.authorName,
      url: SITE_URL,
    },
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    keywords: article.keywords.join(', '),
    inLanguage: 'en-US',
  };
}
