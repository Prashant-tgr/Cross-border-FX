import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { buildMetadata, breadcrumbSchema, faqPageSchema } from '@/lib/seo';
import { FAQ_ITEMS } from '@/lib/faq';

export const metadata: Metadata = buildMetadata({
  title: 'FAQ | Cross-Border Payment Routing, FX Spreads & Rails',
  description:
    'Clear answers on cross-border payment routing, FX spread monitoring, SWIFT vs. local payment rails, dynamic FX routing, and how treasury teams optimize international supplier payments.',
  path: '/faq',
  keywords: [
    'what is cross-border payment routing',
    'how does FX spread monitoring work',
    'SWIFT vs local payment rails',
    'what is an FX spread',
    'how does dynamic FX routing work',
    'cross-border payment costs',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'FAQ', path: '/faq' },
];

export default function FaqPage() {
  const faqSchemaPayload = faqPageSchema(
    FAQ_ITEMS.map((item) => ({
      question: item.question,
      answer: `${item.shortAnswer} ${item.details.join(' ')}`,
    }))
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd data={[faqSchemaPayload, breadcrumbSchema(BREADCRUMBS)]} />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-12">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Answer Engine &amp; Treasury Reference
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Frequently Asked Questions on Cross-Border FX Routing
            </h1>
            <p className="text-base leading-relaxed text-slate-300 max-w-3xl">
              Direct, concise explanations of cross-border payment routing, FX spreads, local clearing rails, and what
              the Cross-Border FX Spread &amp; Remittance Router software provides.
            </p>
          </div>
        </div>

        {/* Jump Links */}
        <nav aria-label="FAQ Questions" className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Quick Index</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
            {FAQ_ITEMS.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="text-emerald-400 hover:text-emerald-300 transition">
                  {item.question}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Visible Q&A Articles matching FAQPage Schema */}
        <section className="space-y-6" aria-label="Questions and Answers">
          {FAQ_ITEMS.map((item) => (
            <article
              key={item.id}
              id={item.id}
              className="scroll-mt-24 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 space-y-3"
            >
              <span className="inline-block rounded-md bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                {item.category}
              </span>
              <h2 className="text-lg sm:text-xl font-semibold text-white">{item.question}</h2>
              <p className="text-sm sm:text-base font-medium leading-relaxed text-slate-200">{item.shortAnswer}</p>
              <div className="space-y-2 pt-1 text-sm leading-relaxed text-slate-400">
                {item.details.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Have a technical or integration question?</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Test the workspace directly or send an inquiry regarding API and rail integration.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/app"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
