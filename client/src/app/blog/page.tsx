import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { buildMetadata, breadcrumbSchema } from '@/lib/seo';
import { BLOG_POSTS } from '@/lib/blog';

export const metadata: Metadata = buildMetadata({
  title: 'Blog & Guides | B2B Cross-Border FX & Payment Routing Insights',
  description:
    'Educational articles for corporate treasury teams, importers, and finance leaders on SWIFT vs. local payment rails, FX spreads, basis points, and international supplier remittance.',
  path: '/blog',
  keywords: [
    'cross-border payment blog',
    'SWIFT vs local payment rails',
    'FX spread guide',
    'treasury payment optimization',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Blog', path: '/blog' },
];

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd data={breadcrumbSchema(BREADCRUMBS)} />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-12">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Educational Resources
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Cross-Border FX &amp; Treasury Routing Guides
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Practical, technical explainers written for finance operations managers, importers, and treasury teams
              evaluating international supplier payment costs and multi-rail clearing architecture.
            </p>
          </div>
        </div>

        <section aria-label="Published Articles" className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {BLOG_POSTS.map((post) => (
            <article
              key={post.slug}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-emerald-400 font-medium">
                    {post.category}
                  </span>
                  <time dateTime={post.publishedAt}>{post.publishedAt.slice(0, 10)}</time>
                  <span>{post.readingTimeMinutes} min read</span>
                </div>

                <h2 className="text-xl font-bold text-white leading-snug">
                  <Link href={`/blog/${post.slug}`} className="hover:text-emerald-400 transition">
                    {post.title}
                  </Link>
                </h2>

                <p className="text-sm text-slate-300 leading-relaxed">{post.description}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-500">{post.authorName}</span>
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition shrink-0"
                >
                  Read guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
