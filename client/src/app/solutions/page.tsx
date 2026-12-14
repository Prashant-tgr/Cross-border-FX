import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, Ship, Briefcase, Repeat, ArrowRight, CheckCircle2 } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { buildMetadata, breadcrumbSchema } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'International Supplier Payment Solutions',
  description:
    'Built for international supplier payments, business remittance, and international remittance planning across finance and corporate treasury teams.',
  path: '/solutions',
  keywords: [
    'international supplier payments',
    'business remittance',
    'international remittance',
    'treasury management software',
    'B2B international payments',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Solutions', path: '/solutions' },
];

const SOLUTIONS = [
  {
    icon: Briefcase,
    title: 'Corporate Treasury Teams',
    summary:
      'Gain basis-point visibility across currency corridors and standardize how transfer policies balance cost, speed, and counterparty reliability.',
    points: [
      'Benchmark every payment quote against interbank mid-market rates and standard SWIFT bank spreads.',
      'Select Lowest Cost, Instant Rails, Max Reliability, or Balanced routing rules per transaction.',
      'Review per-transfer cost and savings breakdowns in a dedicated audit tab.',
    ],
  },
  {
    icon: Ship,
    title: 'Import & Export Businesses',
    summary:
      'Reduce the risk of intermediary lifting-fee short payments and unexpected delays when releasing overseas shipments and supplier invoices.',
    points: [
      'Compare traditional SWIFT timelines against faster local clearing options (e.g., SEPA Instant, Faster Payments, NEFT/IMPS, Pix).',
      'Track exact net landed payout currency before authorizing an invoice disbursement.',
      'Maintain structured IBAN, SWIFT/BIC, and bank records for international vendors.',
    ],
  },
  {
    icon: Building2,
    title: 'Finance Operations Managers',
    summary:
      'Replace fragmented spreadsheets with a unified supplier directory, invoice-linked routing log, and clear approval review figures.',
    points: [
      'Onboard new international suppliers directly from the remittance flow or supplier directory.',
      'Attach commercial invoice reference numbers to every transfer record.',
      'Lock evaluated quotes for 120 seconds so reviewers verify consistent figures.',
    ],
  },
  {
    icon: Repeat,
    title: 'Businesses Making Recurring International Supplier Payments',
    summary:
      'Optimize repeat cross-border settlements across key trade corridors without re-entering beneficiary details or guessing which rail is favorable.',
    points: [
      'Save each supplier’s settlement currency and preferred routing strategy.',
      'Switch corridors cleanly across USD, EUR, GBP, INR, SGD, JPY, BRL, and MXN.',
      'Track cumulative payment volume and direct fee efficiency across historical dispatches.',
    ],
  },
];

export default function SolutionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd data={breadcrumbSchema(BREADCRUMBS)} />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-16">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">B2B Use Cases</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Solutions for International Supplier Payments &amp; Business Remittance
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Cross-Border FX is B2B FX spread analysis and payment routing software designed for businesses, finance
              teams, and treasury professionals managing international remittance workflows. Evaluate FX spreads across
              rails and providers before executing transfers through connected banking or payout APIs.
            </p>
          </div>
        </div>

        {/* Direct AEO Question Block */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-2.5">
            <h2 className="text-lg font-semibold text-white">
              How can treasury teams optimize international supplier payments?
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Treasury teams optimize international supplier payments by storing verified IBAN/SWIFT beneficiary profiles,
              comparing local clearing and fintech rails against SWIFT on every corridor, locking quotes before approval,
              and logging effective conversion rates against a bank benchmark.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-2.5">
            <h2 className="text-lg font-semibold text-white">
              How can businesses reduce international payment costs?
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Businesses reduce international payment costs by evaluating total effective cost—combining both visible wire
              fees and hidden basis-point FX spreads—and routing eligible corridors away from multi-hop correspondent
              wires when faster, lower-spread rails exist.
            </p>
          </article>
        </section>

        {/* Solutions Grid */}
        <section aria-labelledby="audiences-heading" className="space-y-8">
          <h2 id="audiences-heading" className="text-2xl font-bold text-white">
            Who Uses Cross-Border FX for Business Remittance &amp; Routing Decisions
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {SOLUTIONS.map((sol) => {
              const Icon = sol.icon;
              return (
                <article key={sol.title} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-lg font-semibold text-white">{sol.title}</h3>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{sol.summary}</p>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-400">
                    {sol.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-xl font-bold text-white">Ready to test corridor routing for your team?</h2>
            <p className="text-sm text-slate-300">
              Explore the interactive workspace to compare rail spreads and configure supplier profiles, or review our FAQ
              for architectural details.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/app"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/faq"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              Read FAQ
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
