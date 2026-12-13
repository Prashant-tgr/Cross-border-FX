import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Server, ShieldCheck, Layers, ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { buildMetadata, breadcrumbSchema } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'About | Cross-Border FX Spread & Remittance Router Architecture',
  description:
    'Learn about Cross-Border FX Spread & Remittance Router, its full-stack treasury routing architecture, engineering stack, and clear boundaries between software modeling and external bank execution.',
  path: '/about',
  keywords: [
    'Cross-Border FX Spread & Remittance Router',
    'treasury management software',
    'cross-border payment software architecture',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about' },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd data={breadcrumbSchema(BREADCRUMBS)} />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-14">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">About the Platform</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Transparent Cross-Border FX Routing Software for Modern Finance Teams
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Cross-Border FX Spread &amp; Remittance Router is a B2B treasury software platform built to give finance
              operations teams clear, auditable visibility into foreign exchange spreads, fixed fees, and multi-rail
              settlement pathways before initiating international supplier payments.
            </p>
          </div>
        </div>

        {/* Mission & Thesis */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-white">Why This Platform Exists</h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">
            Many small and mid-market importers pay international invoices through a single corporate bank portal without
            seeing how the quoted exchange rate compares against the interbank mid-market rate or whether domestic
            clearing rails and fintech partners offer a tighter spread or faster settlement SLA.
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">
            Cross-Border FX separates routing intelligence and cost auditing from underlying execution partners so
            treasury teams can inspect candidate rails side-by-side, standardize vendor banking data, and maintain an
            invoice-level audit trail.
          </p>
        </section>

        {/* Engineering Stack */}
        <section aria-labelledby="stack-heading" className="space-y-6">
          <h2 id="stack-heading" className="text-2xl font-bold text-white">
            Production Architecture &amp; Technology Stack
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
              <Layers className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Web &amp; Mobile Clients</h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                Built with Next.js App Router, TypeScript, and Tailwind CSS for the public web platform and{' '}
                <code className="text-slate-200">/app</code> workspace, alongside a React Native / Expo companion client.
              </p>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
              <Server className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Routing &amp; API Layer</h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                Node.js and Express API hosted at <code className="text-slate-200">api.crossboundary.online</code>,
                backed by MongoDB Atlas for supplier profiles, corridor benchmarks, and transfer audit records.
              </p>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
              <ShieldCheck className="h-5 w-5 text-purple-400" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Cloud Deployment &amp; Auth</h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                Containerized standalone deployments on AWS ECS with GitHub Actions CI/CD, JWT sessions, email OTP
                verification, and role-based access controls.
              </p>
            </article>
          </div>
        </section>

        {/* Honest Capability Boundary */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-bold text-white">Clear Distinction Between Software &amp; Regulated Banking</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Cross-Border FX is software for FX spread modeling, multi-rail route comparison, supplier management, and
            payment cost auditing. It is not a chartered bank or standalone money transmitter. Organizations that wish to
            settle live fiat payments integrate licensed external banking or payout partner APIs into the backend
            execution workflow.
          </p>
          <div className="pt-3 flex flex-wrap gap-3">
            <Link
              href="/app"
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              Contact &amp; Inquiries
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
