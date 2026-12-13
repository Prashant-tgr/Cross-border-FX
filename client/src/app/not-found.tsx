import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Compass } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'The requested page could not be found on Cross-Border FX Spread & Remittance Router.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <SiteHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center shadow-xl">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">Error 404</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Page Not Found</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            The resource you requested does not exist or may have moved. Use the links below to return to the platform
            overview or launch the routing workspace.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Homepage
            </Link>
            <Link
              href="/app"
              prefetch={false}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 transition"
            >
              <Compass className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              Open Routing Workspace
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
