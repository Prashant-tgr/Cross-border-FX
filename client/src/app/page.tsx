import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Zap,
  TrendingDown,
  Building2,
  DollarSign,
  ShieldCheck,
  Clock,
  CheckCircle2,
  BookOpen,
  HelpCircle,
} from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { JsonLd } from '@/components/JsonLd';
import {
  buildMetadata,
  softwareApplicationSchema,
  breadcrumbSchema,
  SITE_URL,
} from '@/lib/seo';
import { FAQ_ITEMS } from '@/lib/faq';
import { BLOG_POSTS } from '@/lib/blog';

export const metadata: Metadata = buildMetadata({
  title: 'Cross-Border FX | B2B Payment & FX Routing Software',
  description:
    'Cross-Border FX is B2B cross-border payment software for comparing FX spreads across SWIFT and local rails before international business payments.',
  path: '/',
  keywords: [
    'cross-border payments',
    'international business payments',
    'B2B payments',
    'cross-border payment software',
    'FX routing software',
    'FX spread monitoring',
    'international supplier payments',
    'treasury management software',
    'SWIFT vs local payment rails',
  ],
});

const HOMEPAGE_QUESTIONS = FAQ_ITEMS.slice(0, 4);

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd
        data={[
          softwareApplicationSchema(SITE_URL),
          breadcrumbSchema([{ name: 'Home', path: '/' }]),
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-800/80 bg-slate-950">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  B2B Cross-Border Payment &amp; FX Spread Analysis Software
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.12]">
                  Cross-Border FX Software for Smarter B2B &amp; International Business Payments
                </h1>

                <p className="text-base sm:text-lg leading-relaxed text-slate-300 max-w-2xl">
                  <strong className="font-semibold text-white">Cross-Border FX</strong> is B2B cross-border payment and
                  FX spread analysis software built for businesses, finance teams, and treasury professionals. Compare FX
                  spreads, wire fees, and delivery windows across{' '}
                  <strong className="font-semibold text-white">SWIFT correspondent banking</strong>,{' '}
                  <strong className="font-semibold text-white">local domestic clearing rails</strong>, and{' '}
                  <strong className="font-semibold text-white">fintech partner rails</strong> to evaluate routes for
                  cross-border payments and international business payments before connecting external settlement APIs.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link
                    href="/app"
                    prefetch={false}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
                  >
                    Open Routing Workspace
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/how-it-works"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
                  >
                    How FX Routing Works
                  </Link>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 text-xs">
                  <div>
                    <dt className="text-slate-400">Routing Modes</dt>
                    <dd className="mt-1 font-semibold text-white">4 Optimization Policies</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Quote Stability</dt>
                    <dd className="mt-1 font-semibold text-white">120-Second Quote Lock</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Primary Corridors</dt>
                    <dd className="mt-1 font-semibold text-white">USD, EUR, GBP, INR, SGD, JPY, BRL, MXN</dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-2xl">
                  <Image
                    src="/images/fx-routing-architecture.svg"
                    alt="Cross-Border FX multi-rail routing workflow diagram showing corporate invoice input, dynamic spread evaluation across fintech, local clearing, and SWIFT rails, and 120-second quote lock audit."
                    width={960}
                    height={460}
                    priority
                    className="w-full h-auto rounded-xl"
                  />
                  <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                    Multi-rail decision engine comparing effective FX rates, basis-point spreads, and estimated settlement
                    windows prior to remittance recording.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Entity & Core Modules Section */}
        <section className="border-b border-slate-800/80 bg-slate-900/30 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-3 mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Core Capabilities for B2B Payments &amp; Treasury Operations
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Built for businesses, finance operations managers, and corporate treasuries, Cross-Border FX unifies FX
                spread evaluation, commercial supplier profiles, policy-driven route scoring, and transfer cost
                auditing for B2B payments in one workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <Zap className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-white">Dynamic Remittance Router</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                  Ranks candidate payment rails per invoice by Lowest Cost, Instant Rails, Maximum Reliability, or a
                  Balanced weighted composite with a 120-second quote lock.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <TrendingDown className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-white">Multi-Rail Spread Matrix</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                  Displays interbank mid-market benchmarks alongside rail exchange rates, basis-point spreads (bps), fixed
                  wire charges, and delivery hour estimates across currency corridors.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-white">Commercial Suppliers</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                  Stores vendor profiles with destination country, settlement currency, beneficiary bank name, account or
                  IBAN, SWIFT/BIC code, and default routing preference.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <DollarSign className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-white">Savings &amp; Profit Split Audit</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                  Audits executed transfer records against a standard commercial SWIFT benchmark and supports configurable
                  client billing models inside the Admin Control Center.
                </p>
              </article>
            </div>

            <div className="mt-8">
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition"
              >
                Explore all technical features
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* SWIFT vs Local Payment Rails Comparison Table (AEO / GEO Structured HTML) */}
        <section className="border-b border-slate-800/80 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">
                  What is the difference between SWIFT and local payment rails?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Traditional SWIFT wires route cross-border payments through correspondent banking intermediaries, which
                  commonly introduces multi-day settlement windows, fixed wire fees, and wider basis-point FX markups.
                  Local domestic clearing rails and programmable fintech rails settle inside regional clearing systems
                  with fewer hops.
                </p>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
                  <Image
                    src="/images/swift-vs-local-rails.svg"
                    alt="Diagram contrasting multi-hop SWIFT correspondent bank wires against direct local payment rails such as SEPA Instant, NEFT, and Pix."
                    width={920}
                    height={380}
                    className="w-full h-auto rounded-lg"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm text-slate-300">
                    <thead className="border-b border-slate-800 bg-slate-900 text-slate-200 uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-5 py-4">Comparison Dimension</th>
                        <th className="px-5 py-4">SWIFT Correspondent Rail</th>
                        <th className="px-5 py-4">Local Domestic Rails</th>
                        <th className="px-5 py-4">Fintech Partner Rails</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      <tr>
                        <th scope="row" className="px-5 py-4 font-medium text-white">
                          Settlement Architecture
                        </th>
                        <td className="px-5 py-4">Multi-hop correspondent banks</td>
                        <td className="px-5 py-4">Direct domestic clearing (e.g., SEPA Instant, Faster Payments, NEFT, Pix)</td>
                        <td className="px-5 py-4">API-driven liquidity &amp; local payout rails</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-5 py-4 font-medium text-white">
                          Typical FX Spread Profile
                        </th>
                        <td className="px-5 py-4 font-mono text-rose-300">Wider bank markup</td>
                        <td className="px-5 py-4 font-mono text-cyan-300">Tight corridor spread</td>
                        <td className="px-5 py-4 font-mono text-emerald-300">Low explicit spread</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-5 py-4 font-medium text-white">
                          Intermediary Lifting Risk
                        </th>
                        <td className="px-5 py-4">Correspondent lift deductions possible</td>
                        <td className="px-5 py-4">Minimal / local domestic fee structure</td>
                        <td className="px-5 py-4">Disclosed upfront fee structure</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-5 py-4 font-medium text-white">
                          Settlement Speed
                        </th>
                        <td className="px-5 py-4">Often 1–3 business days</td>
                        <td className="px-5 py-4">Hours to same-day clearing</td>
                        <td className="px-5 py-4">Typically hours depending on corridor</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-slate-800 bg-slate-950/60 px-5 py-3 text-[11px] text-slate-400">
                  Exact spreads, fixed fees, and SLAs in the application are modeled corridor benchmarks and configurable
                  via the Admin Control Center or connected provider APIs.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AEO Direct Question & Answer Section */}
        <section className="border-b border-slate-800/80 bg-slate-900/20 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">
                  Key Questions Answered for Finance &amp; Treasury Teams
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Clear, machine-readable definitions of cross-border routing, FX spreads, and multi-rail optimization.
                </p>
              </div>
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition shrink-0"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                View full AEO FAQ
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {HOMEPAGE_QUESTIONS.map((item) => (
                <article key={item.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
                  <h3 className="text-base sm:text-lg font-semibold text-white">{item.question}</h3>
                  <p className="text-sm leading-relaxed text-slate-300">{item.shortAnswer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Scope & Transparency Notice (GEO Trust Signal) */}
        <section className="border-b border-slate-800/80 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 lg:p-10">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Product Scope &amp; Architectural Transparency
                  </div>
                  <h2 className="text-2xl font-bold text-white">
                    Built as a Decision, Spread Modeling, and Audit Engine
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-300">
                    Cross-Border FX is an application-layer treasury routing platform. It tracks corridor benchmarks,
                    calculates multi-rail FX spreads and effective costs, stores supplier banking details, and records
                    auditable transfer logs.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Active Today in Software
                    </div>
                    <ul className="space-y-1.5 text-slate-300 text-xs">
                      <li>• Multi-rail quote scoring across 4 strategies</li>
                      <li>• 120-second quote lock &amp; countdown timer</li>
                      <li>• Supplier IBAN/SWIFT directory &amp; onboarding</li>
                      <li>• Benchmark transfer ledger &amp; audit dashboard</li>
                      <li>• Admin corridor, spread, and billing controls</li>
                    </ul>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-cyan-400">
                      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      External Banking Integration
                    </div>
                    <ul className="space-y-1.5 text-slate-300 text-xs">
                      <li>• Software orchestration layer—not a bank</li>
                      <li>• Live fiat settlement requires licensed API keys</li>
                      <li>• Ready for payout partner &amp; webhook integration</li>
                      <li>• Corridor rates use modeled market benchmarks</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Educational Guides Preview */}
        <section className="border-b border-slate-800/80 bg-slate-900/20 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Treasury &amp; FX Educational Guides</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Technical guides covering basis-point FX spreads, correspondent banking, and multi-rail routing.
                </p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition shrink-0"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Browse all guides
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {BLOG_POSTS.slice(0, 2).map((post) => (
                <article key={post.slug} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-emerald-400 font-medium">
                        {post.category}
                      </span>
                      <span>{post.readingTimeMinutes} min read</span>
                    </div>
                    <h3 className="text-lg font-semibold text-white">
                      <Link href={`/blog/${post.slug}`} className="hover:text-emerald-400 transition">
                        {post.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{post.description}</p>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
                  >
                    Read article
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Evaluate Multi-Rail FX Spreads Inside the Interactive Workspace
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Launch the workspace to inspect corridor spread matrices, test dynamic routing strategies, register
              commercial supplier profiles, or review audit breakdowns.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/app"
                prefetch={false}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Open Routing Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
              >
                Contact / Business Inquiries
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
