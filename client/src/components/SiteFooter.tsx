import React from 'react';
import Link from 'next/link';
import { ArrowRightLeft } from 'lucide-react';
import { SITE_NAME } from '@/lib/seo';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white font-semibold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm">{SITE_NAME}</span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">
              B2B cross-border FX spread monitoring, multi-rail payment route comparison, and supplier remittance
              auditing software for treasury and finance operations teams.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">Platform</h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/features" className="hover:text-emerald-400 transition">
                  Product Features
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-emerald-400 transition">
                  How FX Routing Works
                </Link>
              </li>
              <li>
                <Link href="/solutions" className="hover:text-emerald-400 transition">
                  B2B Treasury Solutions
                </Link>
              </li>
              <li>
                <Link href="/app" prefetch={false} className="hover:text-emerald-400 transition">
                  Treasury Workspace (/app)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">Knowledge &amp; AEO</h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/faq" className="hover:text-emerald-400 transition">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-emerald-400 transition">
                  Treasury &amp; FX Guides
                </Link>
              </li>
              <li>
                <Link href="/blog/swift-vs-local-payment-rails-b2b-guide" className="hover:text-emerald-400 transition">
                  SWIFT vs. Local Payment Rails
                </Link>
              </li>
              <li>
                <Link href="/blog/understanding-fx-spreads-and-basis-points" className="hover:text-emerald-400 transition">
                  Understanding FX Spreads
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">Company</h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/about" className="hover:text-emerald-400 transition">
                  About the Platform
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-emerald-400 transition">
                  Business &amp; API Inquiries
                </Link>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-emerald-400 transition">
                  XML Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>
            Cross-Border FX Spread &amp; Remittance Router • Treasury routing software &amp; spread modeling platform.
          </p>
          <p>
            Software decision layer — external banking or licensed payout execution depends on connected partner APIs.
          </p>
        </div>
      </div>
    </footer>
  );
}
