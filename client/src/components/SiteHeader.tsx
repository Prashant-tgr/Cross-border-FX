import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MobileMenu } from './MobileMenu';

const NAV_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/faq', label: 'FAQ' },
  { href: '/blog', label: 'Blog' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 min-w-0 group">
          <img
            src="/cfx-logo.png"
            alt="CFX"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 object-contain"
          />
          <span className="flex flex-col min-w-0">
            <span className="text-sm sm:text-base font-semibold tracking-tight text-white truncate">
              Cross-Border FX
            </span>
            <span className="hidden lg:block text-[11px] text-slate-400 truncate">
              Spread &amp; Remittance Router
            </span>
          </span>
        </Link>

        <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-1 lg:gap-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-2.5 py-2 text-xs lg:text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/app"
            prefetch={false}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs lg:text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition whitespace-nowrap"
          >
            Launch App
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <MobileMenu links={NAV_LINKS} />
        </div>
      </div>
    </header>
  );
}
