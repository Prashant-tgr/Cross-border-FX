import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  Zap,
  TrendingDown,
  Building2,
  DollarSign,
  Sliders,
  Lock,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import {
  buildMetadata,
  breadcrumbSchema,
  softwareApplicationSchema,
  absoluteUrl,
} from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'FX Optimization & Spread Comparison',
  description:
    'Compare FX optimization tools in Cross-Border FX: foreign exchange optimization, FX spread comparison, 120-second quote locks, and supplier profiles.',
  path: '/features',
  keywords: [
    'FX optimization',
    'foreign exchange optimization',
    'FX spread comparison',
    'FX routing software features',
    'treasury management software',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Features', path: '/features' },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd
        data={[
          softwareApplicationSchema(absoluteUrl('/features')),
          breadcrumbSchema(BREADCRUMBS),
        ]}
      />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-16">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Platform Capabilities</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              FX Optimization &amp; Multi-Rail FX Spread Comparison Features
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Cross-Border FX is B2B cross-border payment and FX spread analysis software built for businesses, finance
              teams, and treasury professionals. Its modules streamline foreign exchange optimization and FX spread
              comparison so fee drag and delivery trade-offs are clear before authorizing payments through external
              banking partners.
            </p>
          </div>
        </div>

        {/* Core Modules */}
        <section aria-labelledby="modules-heading" className="space-y-8">
          <h2 id="modules-heading" className="text-2xl font-bold text-white">
            Five Integrated Modules for Foreign Exchange Optimization &amp; Route Analysis
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <Zap className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold text-white">1. Dynamic Remittance Router</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Evaluates active candidate rails across a corridor and scores each route using the selected corporate
                policy: <strong className="text-white">Lowest Cost</strong>, <strong className="text-white">Fastest Delivery</strong>,{' '}
                <strong className="text-white">Max Reliability</strong>, or <strong className="text-white">Balanced</strong>.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  120-second quote countdown timer to stabilize approval reviews
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  Automatic badges for Optimal Route, Lowest Cost, and Fastest Rail
                </li>
              </ul>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <TrendingDown className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold text-white">2. Multi-Rail Spread Matrix</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Tracks corridor benchmarks (such as USD-EUR, USD-INR, USD-GBP, GBP-EUR, USD-SGD, EUR-BRL, USD-JPY, and
                USD-MXN) with basis-point spread visibility against mid-market rates.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                  Compares SWIFT Correspondent Network, Local Domestic Clearing, and Fintech Partner rails
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                  Surfaces fixed fee, spread bps, effective rate, and delivery SLA per corridor
                </li>
              </ul>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold text-white">3. Commercial Supplier Directory</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Provides onboarding and management of international vendors with full settlement fields so finance
                teams do not re-enter beneficiary banking codes on recurring invoices.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  Stores country, settlement currency, bank name, IBAN/account number, and SWIFT/BIC
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  Links each supplier’s preferred routing strategy directly to the payment form
                </li>
              </ul>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <DollarSign className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold text-white">4. Savings &amp; Profit Split Audit</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Logs invoice-referenced transfer records with mid-market rate, effective conversion rate, direct fees,
                and calculated benchmark bank comparison for treasury auditability.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-purple-400 shrink-0" aria-hidden="true" />
                  Supports both fixed monthly retainer and savings-split commercial models
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-purple-400 shrink-0" aria-hidden="true" />
                  Maintains persistent MongoDB transfer history per authenticated organization
                </li>
              </ul>
            </article>
          </div>

          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 border border-slate-700 text-purple-300">
                <Sliders className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-semibold text-white">5. Role-Based Admin Control Center</h3>
                <p className="text-xs text-slate-400">Restricted to authenticated admin roles</p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Allows platform administrators to provision new currency corridors, adjust basis-point spreads, fixed fees,
              percentage fees, and estimated delivery hours per rail, toggle rails active or disabled, and update client
              commercial billing tiers.
            </p>
          </article>
        </section>

        {/* Architecture & Security */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Authentication &amp; Production Controls
            </div>
            <h2 className="text-2xl font-bold text-white">Security, Verification, and API Architecture</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              The platform separates the crawlable marketing pages from the authenticated application workspace at{' '}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">/app</code>. Backend endpoints are
              protected by JWT authentication, email OTP verification, password-reset codes, Helmet HTTP security
              headers, CORS origin controls, and endpoint rate limiting.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/app"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Try the Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
              >
                See Routing Math
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Image
              src="/images/fx-routing-architecture.svg"
              alt="Diagram of the Cross-Border FX multi-rail evaluation pipeline from supplier input to 120-second quote lock and audit record."
              width={960}
              height={460}
              className="w-full h-auto rounded-xl border border-slate-800"
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
