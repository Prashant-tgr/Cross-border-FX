'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { API_BASE_URL, completePricingOnboardingApi } from '@/lib/api';
import { PRICING } from '@/config/pricing';

const COMPARISON = [
  {
    feature: 'FX Dashboard & Spread Monitoring',
    starter: 'Basic (3 corridors)',
    growth: 'Extended (up to 10)',
    business: 'Advanced spread analytics',
    enterprise: 'Custom configuration',
    note: 'Enforced in /api/rates/corridors and /api/rates/quote.',
  },
  {
    feature: 'Currency Corridors',
    starter: '3 core (USD-EUR, GBP, INR)',
    growth: 'Up to 10 corridors',
    business: 'All supported corridors',
    enterprise: 'All + custom corridors',
    note: 'Currently 8 live corridors configured in the routing engine.',
  },
  {
    feature: 'Routing Strategies',
    starter: 'Lowest Cost only',
    growth: 'All 4 strategies',
    business: 'All 4 + Custom Rules',
    enterprise: 'Custom rules + SLA profiles',
    note: 'Custom rail type, SLA cap, and reliability filters enforced on Business.',
  },
  {
    feature: 'Quote Locking',
    starter: false,
    growth: '120-second lock',
    business: '120-second lock',
    enterprise: '120-second lock',
    note: 'Returns expiresInSeconds=120 when entitled.',
  },
  {
    feature: 'Historical Analytics Window',
    starter: '7 days',
    growth: '90 days',
    business: '365 days (1 year)',
    enterprise: '365 days+',
    note: 'Enforced server-side on /api/transfers and /api/transfers/analytics.',
  },
  {
    feature: 'Reporting & CSV Export',
    starter: 'Basic on-screen view',
    growth: 'Exportable CSV reports',
    business: 'Advanced CSV (spread & benchmark cols)',
    enterprise: 'Custom export schemas',
    note: 'CSV export endpoint /api/transfers/export enforces Growth+ access.',
  },
  {
    feature: 'Support Queue Priority',
    starter: 'Standard',
    growth: 'Standard',
    business: 'Priority queue',
    enterprise: 'Priority dedicated desk',
    note: 'Payment support tickets tagged by active subscription entitlement.',
  },
  {
    feature: 'Team Seats & API/Webhooks',
    starter: '1 account seat • No API',
    growth: 'Up to 3 seats / limited API — Coming soon',
    business: 'Up to 10 seats / full API & webhooks — Coming soon',
    enterprise: 'Up to 25 seats / custom API — Coming soon',
    note: 'No self-service seat, API-key, or webhook-management workflows are currently operational.',
  },
] as const;

export default function PricingPage() {
  const router = useRouter();
  const [checkingPlan, setCheckingPlan] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const submitting = useRef(false);
  const [razorpayReady, setRazorpayReady] = useState(false);

  useEffect(() => {
    const existingScript = document.querySelector<HTMLScriptElement>('script[data-cfx-razorpay]');
    if (existingScript) {
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        setRazorpayReady(true);
      } else {
        existingScript.addEventListener('load', () => setRazorpayReady(true), { once: true });
      }
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.cfxRazorpay = 'true';
    script.onload = () => setRazorpayReady(true);
    script.onerror = () => setCheckoutError('Razorpay Checkout could not load. Check your network connection and retry.');
    document.body.appendChild(script);
  }, []);

  const selectPlan = async (planId: string) => {
    if (submitting.current) return;
    setCheckoutError('');
    setCheckoutNotice('');
    if (planId === 'enterprise') {
      router.push('/contact');
      return;
    }
    if (planId === 'starter') {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        try {
          await completePricingOnboardingApi('starter');
        } catch {
          // Non-blocking if guest or unverified
        }
      }
      router.push('/app');
      return;
    }

    const token = localStorage.getItem('token');

    submitting.current = true;
    setCheckingPlan(planId);
    let checkoutOpened = false;
    try {
      const createResponse = await fetch(`${API_BASE_URL}/payments/razorpay/subscription/create`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ planId }),
      });
      const checkout = await createResponse.json();
      if (!createResponse.ok) throw new Error(checkout.message || 'Unable to start checkout.');
      if (checkout.provider === 'mock' || checkout.simulated) {
        throw new Error('Mock payment mode is active. This backend response is not a real Razorpay transaction and was not submitted for mock success activation.');
      }
      if (checkout.provider === 'razorpay') {
        const RazorpayCheckout = (window as unknown as {
          Razorpay?: new (options: unknown) => {
            open: () => void;
            on: (event: string, handler: (response: unknown) => void) => void;
          };
        }).Razorpay;
        if (!RazorpayCheckout) throw new Error('Razorpay Checkout has not loaded. Please try again.');
        const checkoutInstance = new RazorpayCheckout({
          key: checkout.keyId,
          subscription_id: checkout.subscriptionId,
          name: 'Cross-Border FX',
          description: `${planId === 'growth' ? 'Growth' : 'Business'} monthly subscription`,
          handler: async (response: { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string }) => {
            try {
              const verifyResponse = await fetch(`${API_BASE_URL}/payments/razorpay/verify`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_subscription_id: response.razorpay_subscription_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const verification = await verifyResponse.json();
              if (!verifyResponse.ok) throw new Error(verification.message || 'Unable to verify subscription.');
              const statusResponse = await fetch(`${API_BASE_URL}/payments/subscription/status`, {
                credentials: 'include',
                headers: { 'X-Requested-With': 'XMLHttpRequest', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
              });
              if (!statusResponse.ok) throw new Error('Payment was verified, but subscription status could not be refreshed.');
              setCheckoutNotice('Payment verified by the backend and subscription entitlements activated.');
              submitting.current = false;
              setCheckingPlan(null);
              router.push('/billing');
            } catch (verificationError) {
              submitting.current = false;
              setCheckingPlan(null);
              setCheckoutError(verificationError instanceof Error ? verificationError.message : 'Unable to verify subscription.');
            }
          },
          modal: {
            ondismiss: () => {
              submitting.current = false;
              setCheckingPlan(null);
              setCheckoutNotice('Checkout cancelled. No backend payment verification was performed.');
            },
          },
        });
        checkoutInstance.on('payment.failed', () => {
          submitting.current = false;
          setCheckingPlan(null);
          setCheckoutError('Razorpay payment failed. Please retry; no payment success was accepted without backend verification.');
        });
        checkoutInstance.open();
        checkoutOpened = true;
        return;
      }
      throw new Error('Checkout response did not identify a supported Razorpay or mock provider.');
    } catch (error) {
      submitting.current = false;
      setCheckingPlan(null);
      setCheckoutError(error instanceof Error ? error.message : 'Unable to start checkout.');
    } finally {
      if (!checkoutOpened) {
        submitting.current = false;
        setCheckingPlan(null);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-slate-800/80 px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Plans & pricing</p>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">Compare payment routes with a plan built for your treasury workflow</h1>
            <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-slate-300 sm:text-base">
              Monthly launch pricing in USD. Plan entitlements—including corridor limits, routing strategies, custom rules, quote locks, analytics windows, and CSV exports—are enforced by the backend.
            </p>
            <p className="mt-3 text-xs text-slate-500">Annual billing is unavailable until annual prices are configured.</p>
          </div>
        </section>

        {checkoutError && (
          <div className="mx-auto mt-8 max-w-6xl px-4">
            <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">{checkoutError}</p>
          </div>
        )}
        {checkoutNotice && (
          <div className="mx-auto mt-8 max-w-6xl px-4">
            <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">{checkoutNotice}</p>
          </div>
        )}

        <section className="relative mx-auto grid max-w-7xl gap-5 px-4 py-14 sm:grid-cols-2 xl:grid-cols-4" aria-label="Pricing plans">
          <div className="pointer-events-none absolute inset-x-0 top-8 h-64 overflow-hidden" aria-hidden="true">
            <div className="absolute left-1/4 h-72 w-72 rounded-full bg-emerald-500/10 blur-[120px]" />
            <div className="absolute right-1/4 h-72 w-72 rounded-full bg-cyan-500/10 blur-[120px]" />
          </div>
          {PRICING.plans.map((plan) => {
            const standardPrice = plan.standardPrice ?? 0;
            const launchPrice = plan.price ?? 0;
            const discount = standardPrice && launchPrice ? Math.round((1 - launchPrice / standardPrice) * 100) : 0;
            return (
              <article
                key={plan.id}
                className={`relative flex min-h-[410px] flex-col rounded-3xl border p-5 backdrop-blur-xl sm:p-6 ${
                  plan.recommended
                    ? 'border-emerald-400/45 bg-gradient-to-b from-emerald-500/[0.14] via-slate-900/65 to-slate-950/75 shadow-[0_24px_70px_-15px_rgba(16,185,129,0.28),inset_0_1px_0_0_rgba(255,255,255,0.2)]'
                    : plan.id === 'business'
                    ? 'border-cyan-400/30 bg-gradient-to-b from-cyan-500/[0.09] via-slate-900/60 to-slate-950/70 shadow-[0_20px_60px_-15px_rgba(6,182,212,0.18),inset_0_1px_0_0_rgba(255,255,255,0.16)]'
                    : 'border-white/15 bg-gradient-to-b from-white/[0.06] via-slate-900/55 to-slate-950/70 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7),inset_0_1px_0_0_rgba(255,255,255,0.14)]'
                }`}
              >
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">{plan.name}</h2>
                  {(plan.badgeText || plan.recommended) && (
                    <span className="rounded-full bg-emerald-400 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(52,211,153,0.4)]">
                      {plan.badgeText || 'MOST POPULAR'}
                    </span>
                  )}
                </div>
                {plan.price === null ? (
                  <div className="mt-4">
                    <p className="text-3xl font-bold text-white">Custom</p>
                    <p className="mt-2 text-sm text-slate-400">{plan.tagline}</p>
                  </div>
                ) : (
                  <div className="mt-4 min-h-[88px]">
                    {standardPrice > launchPrice && (
                      <p className="text-sm text-slate-500">Standard <span className="line-through">${standardPrice}/mo</span></p>
                    )}
                    <p><span className="text-4xl font-bold text-white">${launchPrice}</span>{launchPrice > 0 && <span className="text-sm text-slate-400">/month</span>}</p>
                    {discount > 0 && <p className="mt-2 text-xs font-semibold text-emerald-300">{discount}% launch discount</p>}
                    {launchPrice === 0 && <p className="mt-2 text-xs text-slate-400">Free</p>}
                  </div>
                )}
                <div className="relative my-4 border-t border-dashed border-white/15" aria-hidden="true" />
                <ul className="flex-1 space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2 text-xs leading-5 text-slate-200"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />{feature}</li>
                  ))}
                  {plan.limitations && plan.limitations.length > 0 && (
                    <li className="mt-2 border-t border-white/10 pt-2 text-[11px] text-slate-400">
                      {plan.limitations.join(' • ')}
                    </li>
                  )}
                </ul>
                <button
                  type="button"
                  onClick={() => void selectPlan(plan.id)}
                  disabled={checkingPlan !== null || (!razorpayReady && plan.id !== 'starter' && plan.id !== 'enterprise')}
                  className={`mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                    plan.recommended
                      ? 'bg-emerald-400 text-slate-950 shadow-[0_8px_24px_-6px_rgba(52,211,153,0.45)] hover:bg-emerald-300'
                      : plan.id === 'business'
                      ? 'border border-cyan-400/40 bg-cyan-400/15 text-cyan-100 hover:bg-cyan-400/25'
                      : 'border border-white/20 bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  {checkingPlan === plan.id ? 'Preparing…' : plan.id === 'enterprise' ? 'Contact sales' : plan.id === 'starter' ? 'Start free' : 'Choose plan'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </section>

        <section className="border-y border-slate-800/80 bg-slate-900/25 px-4 py-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Plan entitlements comparison</h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">Runtime capabilities enforced across our API. Team seats, API keys, and webhook management are not yet operational.</p>
            <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="bg-slate-900 text-white">
                  <tr>{['Capability', 'Starter', 'Growth', 'Business', 'Enterprise'].map((heading) => <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.feature} className="border-t border-slate-800 bg-slate-950/70">
                      <th className="px-4 py-4 font-medium text-slate-200">{row.feature}<p className="mt-1 max-w-xs text-xs font-normal text-slate-500">{'note' in row ? row.note : ''}</p></th>
                      {(['starter', 'growth', 'business', 'enterprise'] as const).map((planId) => (
                        <td key={planId} className="px-4 py-4 text-slate-300">
                          {typeof row[planId] === 'boolean' ? (row[planId] ? <Check className="h-4 w-4 text-emerald-400" aria-label="Available" /> : <X className="h-4 w-4 text-slate-600" aria-label="Not included" />) : row[planId]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold text-white">Frequently asked questions</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              ['Is annual billing available?', 'No. Annual prices and billing configuration are not currently defined, so the page only presents monthly billing.'],
              ['Are plan limits enforced by the backend?', 'Yes. Corridor limits, routing strategies, custom routing rules, 120s quote locks, 7d/90d/365d history windows, CSV exports, and priority support routing are enforced server-side.'],
              ['Can I start checkout without signing in?', 'No. Sign in or create an account first so billing can be associated with your account.'],
              ['Are team invites and self-serve API keys active yet?', 'No. Team seat provisioning, self-service API keys, and webhook management are coming soon and are not currently operational.'],
            ].map(([question, answer]) => (
              <details key={question} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
                <summary className="cursor-pointer font-semibold text-white">{question}</summary>
                <p className="mt-3 text-sm leading-6 text-slate-400">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="border-t border-slate-800 px-4 py-14">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-7 sm:flex-row sm:items-center">
            <div><h2 className="text-2xl font-bold text-white">Ready to evaluate your next payment route?</h2><p className="mt-2 text-sm text-slate-300">Sign in to continue, or contact us for Enterprise requirements.</p></div>
            <button type="button" onClick={() => router.push('/app')} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400">Open workspace <ArrowRight className="h-4 w-4" /></button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
