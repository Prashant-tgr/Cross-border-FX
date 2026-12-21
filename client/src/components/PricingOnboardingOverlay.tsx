'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { PRICING } from '@/config/pricing';
import {
  API_BASE_URL,
  completePricingOnboardingApi,
  fetchSubscriptionStatusApi,
} from '@/lib/api';
import { PlanEntitlements, SubscriptionPlanId } from '@/types/fx';

interface PricingOnboardingOverlayProps {
  open: boolean;
  isFirstTimeOnboarding: boolean;
  currentPlan: SubscriptionPlanId;
  userName?: string;
  onClose: () => void;
  onPlanActivated: (payload: {
    selectedPlan: SubscriptionPlanId;
    entitlements: PlanEntitlements;
    pricingOnboardingCompleted: boolean;
    message: string;
  }) => void;
  onCheckoutCancelledOrFailed: (payload: { message: string; isError: boolean }) => void;
}

const ONBOARDING_PLAN_IDS: Array<'starter' | 'growth' | 'business' | 'enterprise'> = [
  'starter',
  'growth',
  'business',
  'enterprise',
];

export function PricingOnboardingOverlay({
  open,
  isFirstTimeOnboarding,
  currentPlan,
  userName,
  onClose,
  onPlanActivated,
  onCheckoutCancelledOrFailed,
}: PricingOnboardingOverlayProps) {
  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-cfx-razorpay]');
    if (existingScript) {
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        setRazorpayReady(true);
      } else {
        existingScript.addEventListener('load', () => setRazorpayReady(true), { once: true });
      }
    } else {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.dataset.cfxRazorpay = 'true';
      script.onload = () => setRazorpayReady(true);
      script.onerror = () =>
        setLocalError('Razorpay Checkout could not load. Check your network connection and try again.');
      document.body.appendChild(script);
    }

    const focusTimer = window.setTimeout(() => {
      skipBtnRef.current?.focus();
    }, 80);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !inFlightRef.current) {
        void handleSkipOrDismiss();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const tickets = PRICING.plans.filter((plan): plan is (typeof PRICING.plans)[number] & { id: 'starter' | 'growth' | 'business' | 'enterprise' } =>
    ONBOARDING_PLAN_IDS.includes(plan.id as 'starter' | 'growth' | 'business' | 'enterprise')
  );

  const handleSkipOrDismiss = async () => {
    if (inFlightRef.current) return;
    if (!isFirstTimeOnboarding) {
      onClose();
      return;
    }
    inFlightRef.current = true;
    setProcessingAction('skip');
    setLocalError(null);
    try {
      const result = await completePricingOnboardingApi('skip');
      onPlanActivated({
        selectedPlan: result.selectedPlan,
        entitlements: result.entitlements,
        pricingOnboardingCompleted: true,
        message:
          result.entitlements.paidAccess
            ? `Onboarding dismissed. Your active ${result.selectedPlan.toUpperCase()} subscription remains unchanged.`
            : 'Continuing on the Starter (Free) plan. You can upgrade anytime from Pricing / Upgrade in the top bar.',
      });
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Unable to save onboarding preference.');
    } finally {
      inFlightRef.current = false;
      setProcessingAction(null);
    }
  };

  const handleChooseStarter = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setProcessingAction('starter');
    setLocalError(null);
    try {
      const result = await completePricingOnboardingApi('starter');
      onPlanActivated({
        selectedPlan: result.selectedPlan,
        entitlements: result.entitlements,
        pricingOnboardingCompleted: true,
        message:
          result.entitlements.paidAccess
            ? `Starter selection noted while your active ${result.selectedPlan.toUpperCase()} subscription remains active until cycle end.`
            : 'Starter (Free) plan activated with 3 core currency corridors and 7-day analytics.',
      });
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Unable to activate Starter plan.');
    } finally {
      inFlightRef.current = false;
      setProcessingAction(null);
    }
  };

  const handleChoosePaidPlan = async (planId: 'growth' | 'business') => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setProcessingAction(planId);
    setLocalError(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    let checkoutOpened = false;

    try {
      const createResponse = await fetch(`${API_BASE_URL}/payments/razorpay/subscription/create`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ planId }),
      });
      const checkout = await createResponse.json();
      if (!createResponse.ok) {
        throw new Error(checkout.message || 'Unable to start Razorpay subscription checkout.');
      }
      if (checkout.provider === 'mock' || checkout.simulated) {
        throw new Error(
          'Live Razorpay checkout is not active on this server response. Mock subscription checkout was blocked.'
        );
      }
      if (checkout.provider !== 'razorpay') {
        throw new Error('Checkout response did not return a valid Razorpay subscription.');
      }

      const RazorpayCheckout = (
        window as unknown as {
          Razorpay?: new (options: unknown) => {
            open: () => void;
            on: (event: string, handler: (response: unknown) => void) => void;
          };
        }
      ).Razorpay;

      if (!RazorpayCheckout) {
        throw new Error('Razorpay Checkout SDK is still loading. Please retry in a moment.');
      }

      const planLabel = planId === 'growth' ? 'Growth' : 'Business';
      const checkoutInstance = new RazorpayCheckout({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        name: 'Cross-Border FX',
        description: `${planLabel} Monthly Subscription`,
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_subscription_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyResponse = await fetch(`${API_BASE_URL}/payments/razorpay/verify`, {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_subscription_id: response.razorpay_subscription_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verification = await verifyResponse.json();
            if (!verifyResponse.ok) {
              throw new Error(verification.message || 'Unable to verify payment signature.');
            }
            const status = await fetchSubscriptionStatusApi();
            inFlightRef.current = false;
            setProcessingAction(null);
            onPlanActivated({
              selectedPlan: status.entitlements.plan,
              entitlements: status.entitlements,
              pricingOnboardingCompleted: true,
              message: `${planLabel} plan verified and activated! All ${planLabel} workspace entitlements are now unlocked.`,
            });
          } catch (verifyErr: unknown) {
            inFlightRef.current = false;
            setProcessingAction(null);
            onCheckoutCancelledOrFailed({
              isError: true,
              message:
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'Subscription verification failed. Reopen Pricing / Upgrade anytime to retry.',
            });
          }
        },
        modal: {
          ondismiss: () => {
            inFlightRef.current = false;
            setProcessingAction(null);
            if (isFirstTimeOnboarding) {
              void completePricingOnboardingApi('skip').catch(() => undefined);
            }
            onCheckoutCancelledOrFailed({
              isError: false,
              message:
                'Checkout cancelled — no payment was charged. You can continue exploring and reopen Pricing / Upgrade anytime.',
            });
          },
        },
      });

      checkoutInstance.on('payment.failed', () => {
        inFlightRef.current = false;
        setProcessingAction(null);
        if (isFirstTimeOnboarding) {
          void completePricingOnboardingApi('skip').catch(() => undefined);
        }
        onCheckoutCancelledOrFailed({
          isError: true,
          message:
            'Razorpay payment failed and was not activated. Use Pricing / Upgrade in the header whenever you are ready to retry.',
        });
      });

      checkoutInstance.open();
      checkoutOpened = true;
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Unable to start Razorpay checkout.');
    } finally {
      if (!checkoutOpened) {
        inFlightRef.current = false;
        setProcessingAction(null);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cfx-pricing-overlay-title"
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/65 backdrop-blur-md p-3 sm:p-6 flex items-start lg:items-center justify-center motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
    >
      {/* Ambient subtle glass backdrop highlights */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/4 top-12 h-72 w-72 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute right-1/4 bottom-12 h-72 w-72 rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-7xl rounded-[28px] border border-white/15 bg-slate-950/55 p-4 sm:p-7 lg:p-8 shadow-[0_32px_100px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.12)] backdrop-blur-2xl my-auto motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-300 motion-reduce:transition-none">
        {/* Top Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-white/10 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300 backdrop-blur-md">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              {isFirstTimeOnboarding ? 'Workspace Access Pass' : 'Treasury Plan & Entitlements'}
            </div>
            <h2 id="cfx-pricing-overlay-title" className="mt-3 text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white">
              {userName ? `Welcome, ${userName.split(' ')[0]} — choose your treasury pass` : 'Choose your Cross-Border FX plan'}
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-slate-300/90">
              Start immediately on Starter (Free) or unlock expanded corridors, routing strategies, quote locks, CSV exports, and priority support. Skip anytime with zero obligation.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-start shrink-0">
            <button
              ref={skipBtnRef}
              type="button"
              onClick={() => void handleSkipOrDismiss()}
              disabled={processingAction !== null}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 backdrop-blur-md transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
            >
              {processingAction === 'skip' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Entering workspace…
                </>
              ) : isFirstTimeOnboarding ? (
                'Skip for now'
              ) : (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  Close
                </>
              )}
            </button>
          </div>
        </div>

        {localError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs sm:text-sm text-rose-200 backdrop-blur-md"
          >
            {localError}
          </div>
        )}

        {/* Three Floating Glass-Ticket Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 lg:items-stretch">
          {tickets.map((plan, index) => {
            const isPopular = plan.id === 'growth';
            const isBusiness = plan.id === 'business';
            const isCurrent = currentPlan === plan.id && (!isFirstTimeOnboarding || currentPlan !== 'starter');
            const isBusy = processingAction === plan.id;
            const hasDiscount =
              typeof plan.standardPrice === 'number' &&
              typeof plan.price === 'number' &&
              plan.standardPrice > plan.price;

            return (
              <article
                key={plan.id}
                style={{ animationDelay: `${index * 60}ms` }}
                className={`group relative flex flex-col rounded-3xl border p-5 sm:p-6 backdrop-blur-xl transition-all duration-300 motion-reduce:transition-none ${
                  isPopular
                    ? 'border-emerald-400/45 bg-gradient-to-b from-emerald-500/[0.14] via-slate-900/65 to-slate-950/75 shadow-[0_24px_70px_-15px_rgba(16,185,129,0.28),inset_0_1px_0_0_rgba(255,255,255,0.2)] lg:-translate-y-1.5'
                    : isBusiness
                    ? 'border-cyan-400/30 bg-gradient-to-b from-cyan-500/[0.09] via-slate-900/60 to-slate-950/70 shadow-[0_20px_60px_-15px_rgba(6,182,212,0.18),inset_0_1px_0_0_rgba(255,255,255,0.16)]'
                    : 'border-white/15 bg-gradient-to-b from-white/[0.06] via-slate-900/55 to-slate-950/70 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7),inset_0_1px_0_0_rgba(255,255,255,0.14)]'
                }`}
              >
                {/* Ticket top metallic sheen & badge */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
                    {isPopular ? (
                      <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    ) : isBusiness ? (
                      <Crown className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    )}
                    {plan.name.toUpperCase()}
                  </span>

                  {plan.badgeText && (
                    <span className="rounded-full bg-emerald-400 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_4px_16px_rgba(52,211,153,0.4)]">
                      {plan.badgeText}
                    </span>
                  )}
                  {!plan.badgeText && isCurrent && (
                    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                      Active
                    </span>
                  )}
                </div>

                {/* Price Stub */}
                <div className="mt-4">
                  <div className="flex items-baseline gap-2.5">
                    {hasDiscount && (
                      <span className="text-sm font-medium text-slate-400 line-through">
                        ${plan.standardPrice}/mo
                      </span>
                    )}
                    {plan.price === 0 ? (
                      <span className="text-3xl sm:text-4xl font-bold tracking-tight text-white">FREE</span>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                          ${plan.price}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-400">/month</span>
                      </div>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300/85 min-h-[32px]">{plan.tagline}</p>
                </div>

                {/* Perforated ticket divider */}
                <div className="relative my-4 border-t border-dashed border-white/15" aria-hidden="true">
                  <span className="absolute -left-7 -top-2 h-4 w-4 rounded-full bg-slate-950/90 border border-white/10 hidden sm:block" />
                  <span className="absolute -right-7 -top-2 h-4 w-4 rounded-full bg-slate-950/90 border border-white/10 hidden sm:block" />
                </div>

                {/* Features List */}
                <ul className="flex-1 space-y-2 text-xs text-slate-200">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 leading-5">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isPopular ? 'text-emerald-300' : isBusiness ? 'text-cyan-300' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                  {plan.limitations && plan.limitations.length > 0 && (
                    <li className="pt-2 mt-2 border-t border-white/10 text-[11px] text-slate-400">
                      {plan.limitations.join(' • ')}
                    </li>
                  )}
                </ul>

                {/* Ticket CTA */}
                <button
                  type="button"
                  disabled={
                    processingAction !== null ||
                    isCurrent ||
                    (plan.id !== 'starter' && plan.id !== 'enterprise' && !razorpayReady)
                  }
                  onClick={() => {
                    if (plan.id === 'starter') {
                      void handleChooseStarter();
                    } else if (plan.id === 'enterprise') {
                      window.location.assign('/contact');
                    } else {
                      void handleChoosePaidPlan(plan.id);
                    }
                  }}
                  className={`mt-6 min-h-11 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-55 ${
                    isPopular
                      ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-[0_8px_24px_-6px_rgba(52,211,153,0.45)]'
                      : isBusiness
                      ? 'border border-cyan-400/40 bg-cyan-400/15 text-cyan-100 hover:bg-cyan-400/25'
                      : 'border border-white/20 bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {plan.id === 'starter' ? 'Activating Starter…' : 'Opening Razorpay…'}
                    </>
                  ) : isCurrent ? (
                    'Current Active Plan'
                  ) : (
                    <>
                      {plan.ctaLabel}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>

        {/* Bottom Honest Disclosure + Quick Skip */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[11px] text-slate-400 border-t border-white/10 pt-4">
          <p>
            Paid plans process via live Razorpay subscription billing in USD ($). Cross-Border FX provides analytics and multi-rail routing workflows; regulated settlement occurs via external banking/fintech rails.
          </p>
          {isFirstTimeOnboarding && (
            <button
              type="button"
              onClick={() => void handleSkipOrDismiss()}
              disabled={processingAction !== null}
              className="text-left sm:text-right font-medium text-emerald-300 hover:text-emerald-200 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded shrink-0"
            >
              Skip onboarding &amp; stay on Starter
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
