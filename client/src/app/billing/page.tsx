'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/lib/api';
import { PRICING } from '@/config/pricing';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PlanEntitlements } from '@/types/fx';

type Subscription = {
  planId: string;
  status: string;
  billingInterval: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
} | null;

type Payment = {
  _id: string;
  providerPaymentId?: string;
  status: string;
  amountMinor: number;
  currency: string;
  createdAt?: string;
  invoiceUrl?: string;
  invoiceId?: string;
};

const statusClasses: Record<string, string> = {
  active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  paid: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  failed: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  cancelled: 'border-slate-600 bg-slate-800 text-slate-300',
  refunded: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  refund_pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
};

export default function BillingPage() {
  const [subscription, setSubscription] = useState<Subscription>(null);
  const [entitlements, setEntitlements] = useState<PlanEntitlements | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    Promise.all([
      fetch(`${API_BASE_URL}/payments/subscription/status`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_BASE_URL}/payments/history`, { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(async ([statusResponse, historyResponse]) => {
        if (!statusResponse.ok || !historyResponse.ok) throw new Error('Unable to load billing information.');
        const statusJson = await statusResponse.json();
        setSubscription(statusJson.subscription);
        setEntitlements(statusJson.entitlements || null);
        setPayments((await historyResponse.json()).payments || []);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load billing information.'))
      .finally(() => setLoading(false));
  }, []);

  const cancel = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setCancelling(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/payments/subscription/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to cancel subscription.');
      setSubscription(result.subscription);
      if (result.entitlements) setEntitlements(result.entitlements);
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : 'Unable to cancel subscription.');
    } finally {
      setCancelling(false);
    }
  };

  const planName = PRICING.plans.find((plan) => plan.id === subscription?.planId)?.name || subscription?.planId || 'No plan';
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Account</p><h1 className="mt-2 text-3xl font-bold text-white">Billing & payments</h1></div>
          <Link href="/pricing" className="text-sm font-semibold text-emerald-300 hover:text-emerald-200">View plans</Link>
        </div>

        {error && <p role="alert" className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">{error}</p>}
        {loading ? (
          <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-sm text-slate-400" aria-live="polite">Loading billing information…</div>
        ) : !token ? (
          <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="font-semibold text-white">Sign in required</h2>
            <p className="mt-2 text-sm text-slate-400">Sign in to view subscriptions and payment history associated with your account.</p>
            <Link href="/app" className="mt-5 inline-flex rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950">Open login</Link>
          </section>
        ) : (
          <>
            <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:justify-between">
                <div>
                  <h2 className="font-semibold text-white">Current subscription</h2>
                  {subscription ? (
                    <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                      <div><dt className="text-slate-500">Current plan</dt><dd className="mt-1 font-semibold text-white">{planName}</dd></div>
                      <div><dt className="text-slate-500">Status</dt><dd className="mt-1"><span className={`rounded-full border px-2 py-1 text-xs ${statusClasses[subscription.status] || 'border-slate-600 bg-slate-800 text-slate-300'}`}>{subscription.status}</span></dd></div>
                      <div><dt className="text-slate-500">Billing interval</dt><dd className="mt-1 text-slate-200">{subscription.billingInterval || 'Not set'}</dd></div>
                      <div><dt className="text-slate-500">Renewal date</dt><dd className="mt-1 text-slate-200">{subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : 'Not available'}</dd></div>
                    </dl>
                  ) : <p className="mt-4 text-sm text-slate-400">No subscription is associated with this account (Starter Free tier active).</p>}
                  {entitlements && (
                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
                      <span className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1">
                        Effective Tier: <strong className="text-emerald-300 uppercase">{entitlements.plan}</strong>
                      </span>
                      <span className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1">
                        Analytics: {entitlements.analyticsHistoryDays}d
                      </span>
                      <span className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1">
                        CSV Export: {entitlements.exportReports ? 'Enabled' : 'Starter locked'}
                      </span>
                      <span className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1">
                        Support: {entitlements.supportTier}
                      </span>
                    </div>
                  )}
                </div>
                {subscription && subscription.status !== 'cancelled' && (
                  <button type="button" onClick={cancel} disabled={cancelling} className="h-fit rounded-lg border border-rose-500/40 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/10 disabled:opacity-60">
                    {cancelling ? 'Cancelling…' : 'Cancel subscription'}
                  </button>
                )}
              </div>
            </section>

            <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <h2 className="font-semibold text-white">Payment history</h2>
              {payments.length === 0 ? (
                <p className="mt-4 text-sm text-slate-400">No payments have been recorded for this account.</p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wider text-slate-500"><tr><th className="pb-3">Transaction</th><th className="pb-3">Date</th><th className="pb-3">Amount</th><th className="pb-3">Status</th><th className="pb-3">Invoice</th></tr></thead>
                    <tbody>
                      {payments.map((payment) => (
                        <tr key={payment._id} className="border-t border-slate-800">
                          <td className="py-4 font-mono text-xs text-slate-300">{payment.providerPaymentId || 'Pending provider ID'}</td>
                          <td className="py-4 text-slate-400">{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : 'Not available'}</td>
                          <td className="py-4 text-slate-300">{payment.amountMinor != null ? `${(payment.amountMinor / 100).toFixed(2)} ${payment.currency}` : 'Not available'}</td>
                          <td className="py-4"><span className={`rounded-full border px-2 py-1 text-xs ${statusClasses[payment.status] || 'border-slate-600 bg-slate-800 text-slate-300'}`}>{payment.status}</span></td>
                          <td className="py-4">{payment.invoiceUrl ? <a href={payment.invoiceUrl} target="_blank" rel="noreferrer" className="text-emerald-300">View invoice</a> : 'No invoice available'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
