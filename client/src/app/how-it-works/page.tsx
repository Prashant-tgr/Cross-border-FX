import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { buildMetadata, breadcrumbSchema } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'How Cross-Border Payment Routing Works',
  description:
    'See how cross-border payment routing works in Cross-Border FX: evaluate spreads, rank multi-rail payment routing policies, and audit costs.',
  path: '/how-it-works',
  keywords: [
    'cross-border payment routing',
    'international payment routing',
    'multi-rail payment routing',
    'how dynamic FX routing works',
    'FX spread calculation',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'How It Works', path: '/how-it-works' },
];

const STEPS = [
  {
    step: '01',
    title: 'Register Commercial Supplier Banking Profiles',
    description:
      'Finance operations teams select an existing vendor or onboard a new supplier with country, settlement currency, beneficiary bank name, account number or IBAN, SWIFT/BIC code, and preferred routing policy.',
  },
  {
    step: '02',
    title: 'Evaluate Active Corridor Rates & Rail Spreads',
    description:
      'For the selected source and payout currency corridor, the spread aggregator loads the interbank mid-market benchmark alongside active rails across SWIFT Correspondent Network, Local Domestic Clearing, and Fintech Partner rails.',
  },
  {
    step: '03',
    title: 'Score Candidate Routes by Treasury Policy',
    description:
      'The routing engine ranks all active rails according to your selected policy: Lowest Cost (maximum net landed currency), Fastest Delivery (lowest estimated settlement hours), Max Reliability, or Balanced composite weighting.',
  },
  {
    step: '04',
    title: 'Lock the Quote for 120 Seconds Before Approval',
    description:
      'Each quote displays net landed payout currency, effective exchange rate, basis-point spread, fixed and percentage fees, estimated SLA, and comparison against a standard Tier-1 SWIFT benchmark inside a 120-second countdown window.',
  },
  {
    step: '05',
    title: 'Record the Transfer & Audit Benchmark Savings',
    description:
      'When dispatched in the workspace, the invoice reference, selected rail, mid-market benchmark, effective rate, fee breakdown, and audited comparison metrics are persisted to MongoDB for finance review.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd data={breadcrumbSchema(BREADCRUMBS)} />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-16">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Process &amp; Methodology</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              How Cross-Border &amp; Multi-Rail Payment Routing Works
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Cross-Border FX is B2B cross-border payment and FX spread analysis software that helps businesses, finance
              teams, and treasury professionals replace single-bank guesswork with structured international payment
              routing and multi-rail payment routing analysis—while leaving regulated bank transfers to connected payout
              providers.
            </p>
          </div>
        </div>

        {/* Direct AEO Q&A */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-2.5">
            <h2 className="text-lg font-semibold text-white">How does dynamic FX routing work?</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Dynamic FX routing collects exchange rates, basis-point spreads, fixed fees, percentage lift fees, and
              settlement hour estimates for every active payment rail in a currency corridor, then ranks them in real
              time against your chosen priority rule before execution.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-2.5">
            <h2 className="text-lg font-semibold text-white">How are cross-border payment costs calculated?</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Total effective cost equals direct fixed and percentage transfer fees plus the FX spread cost relative to
              the corridor’s mid-market rate: <code className="text-emerald-300">Direct Fees + (Mid Rate − Rail Rate) × Converted Amount</code>.
            </p>
          </article>
        </section>

        {/* 5-Step Workflow */}
        <section aria-labelledby="steps-heading" className="space-y-8">
          <h2 id="steps-heading" className="text-2xl font-bold text-white">
            Step-by-Step International Payment Routing &amp; Evaluation Workflow
          </h2>

          <ol className="space-y-4">
            {STEPS.map((item) => (
              <li
                key={item.step}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 flex flex-col sm:flex-row gap-4 sm:items-start"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 font-mono text-sm font-bold text-emerald-400">
                  {item.step}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-semibold text-white">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-300">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Formula & Visual */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center rounded-2xl border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-white">Transparent Cost Breakdown Formula</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Because banks often bundle margin inside the exchange rate, evaluating direct wire fees alone is misleading.
              The routing engine decomposes every rail quote into five verifiable numbers:
            </p>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-300 space-y-2">
              <p>1. Direct Fees = Fixed Fee + (Amount × % Fee)</p>
              <p>2. Net Source = Amount − Direct Fees</p>
              <p>3. Net Landed = Net Source × Rail Exchange Rate</p>
              <p>4. Spread Cost = (Mid Rate − Rail Rate) × Net Source</p>
              <p className="text-emerald-400">5. Total Effective Cost = Direct Fees + Spread Cost</p>
            </div>
            <Link
              href="/app"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Inspect Live Math in Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <Image
              src="/images/swift-vs-local-rails.svg"
              alt="Comparison of multi-hop SWIFT wire path versus direct local clearing and fintech settlement path."
              width={920}
              height={380}
              className="w-full h-auto rounded-xl border border-slate-800"
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
