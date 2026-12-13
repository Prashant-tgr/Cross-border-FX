import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Globe, Server } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { ContactForm } from '@/components/ContactForm';
import { buildMetadata, breadcrumbSchema, SITE_URL, API_URL } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Contact | Business, Treasury & API Integration Inquiries',
  description:
    'Contact Cross-Border FX Spread & Remittance Router regarding B2B treasury workflows, multi-rail payout API integrations, and enterprise workspace onboarding.',
  path: '/contact',
  keywords: [
    'cross-border payment software contact',
    'FX routing API integration',
    'treasury software demo',
  ],
});

const BREADCRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Contact', path: '/contact' },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <JsonLd data={breadcrumbSchema(BREADCRUMBS)} />
      <SiteHeader />

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-12">
        <div>
          <Breadcrumbs items={BREADCRUMBS} />
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Business Inquiries</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Connect With the Cross-Border FX Team
            </h1>
            <p className="text-base leading-relaxed text-slate-300">
              Reach out regarding treasury onboarding, custom corridor configuration, or connecting licensed external
              payout and FX rate APIs to the routing backend.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          <aside className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
              <h2 className="text-base font-semibold text-white">Platform Endpoints</h2>
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex items-start gap-3">
                  <Globe className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-slate-200">Public Platform &amp; Workspace</p>
                    <p className="font-mono text-xs text-slate-400 break-all">{SITE_URL}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Server className="h-4 w-4 text-cyan-400 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-slate-200">API Service Endpoint</p>
                    <p className="font-mono text-xs text-slate-400 break-all">{API_URL}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-base font-semibold text-white">Explore Directly Before Reaching Out</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                You can test the routing calculator, corridor spread matrix, and supplier directory right inside the
                interactive workspace.
              </p>
              <Link
                href="/app"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Open Routing Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
