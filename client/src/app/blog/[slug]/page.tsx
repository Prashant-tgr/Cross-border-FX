import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { BLOG_POSTS, getBlogPostBySlug } from '@/lib/blog';
import { buildMetadata, breadcrumbSchema, articleSchema } from '@/lib/seo';

interface BlogArticleProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogArticleProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return buildMetadata({
      title: 'Article Not Found',
      description: 'Requested guide was not found.',
      path: `/blog/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: post.seoTitle,
    description: post.description,
    path: `/blog/${post.slug}`,
    keywords: post.keywords,
    type: 'article',
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: [post.authorName],
  });
}

export default async function BlogArticlePage({ params }: BlogArticleProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
    { name: post.title, path: `/blog/${post.slug}` },
  ];

  const relatedPosts = post.relatedSlugs
    .map((relSlug) => getBlogPostBySlug(relSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd
        data={[
          articleSchema({
            title: post.title,
            description: post.description,
            path: `/blog/${post.slug}`,
            publishedAt: post.publishedAt,
            updatedAt: post.updatedAt,
            authorName: post.authorName,
            keywords: post.keywords,
          }),
          breadcrumbSchema(breadcrumbs),
        ]}
      />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-12">
        <article className="space-y-10">
          <header className="space-y-5 border-b border-slate-800 pb-8">
            <Breadcrumbs items={breadcrumbs} />
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-emerald-400 font-medium">
                {post.category}
              </span>
              <time dateTime={post.publishedAt}>Published {post.publishedAt.slice(0, 10)}</time>
              <span>Updated {post.updatedAt.slice(0, 10)}</span>
              <span>{post.readingTimeMinutes} min read</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">{post.title}</h1>
            <p className="text-base leading-relaxed text-slate-300">{post.description}</p>
            <p className="text-xs text-slate-400">
              Author: <span className="text-slate-200 font-medium">{post.authorName}</span>
            </p>
          </header>

          {/* AEO Key Takeaways Box */}
          <section className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-6 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">Key Takeaways</h2>
            <ul className="space-y-2 text-sm text-slate-200">
              {post.keyTakeaways.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Article Sections */}
          <div className="space-y-10">
            {post.sections.map((section) => (
              <section key={section.id} id={section.id} className="space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold text-white">{section.heading}</h2>
                <p className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm font-medium leading-relaxed text-slate-200">
                  {section.summary}
                </p>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-sm sm:text-base leading-relaxed text-slate-300">
                    {paragraph}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/40 p-5 text-sm text-slate-300 list-disc pl-8">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>

        {/* Workspace Callout */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white">Compare Corridor Spreads Directly</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Open the interactive workspace to test routing policies across SWIFT, local clearing, and fintech rails.
            </p>
          </div>
          <Link
            href="/app"
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition shrink-0"
          >
            Open Workspace
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="space-y-4 border-t border-slate-800 pt-10">
            <h2 className="text-lg font-semibold text-white">Related Guides</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/blog/${rel.slug}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-emerald-500/40 transition space-y-1.5"
                >
                  <p className="text-xs text-emerald-400 font-medium">{rel.category}</p>
                  <p className="text-sm font-semibold text-white">{rel.title}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-emerald-400 transition"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to all guides
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
