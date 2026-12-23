'use client';

import { useState } from 'react';
import { useLive } from '@/lib/useLive';
import { fetchPaymentAdminOverview, retryPaymentActivation } from '@/lib/api';

export function PaymentAdminPanel() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setData(await fetchPaymentAdminOverview());
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load payment administration.');
    }
  };

  useLive(load, [], 20000);

  const retry = async (id: string) => {
    await retryPaymentActivation(id);
    await load();
  };

  if (error) return <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">{error}</p>;
  if (!data) return <p className="text-sm text-slate-400">Loading payment administration...</p>;

  return (
    <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-950 p-5">
      <div>
        <h3 className="text-lg font-bold text-white">Payment operations</h3>
        <p className="text-xs text-slate-400">Subscriptions, payments, webhook failures, support tickets, and audit actions.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminTable title="Subscriptions" rows={data.subscriptions} render={(row: any) => (
          <>{row.planId} · {row.status}{(row.status === 'failed' || row.status === 'activation_pending') && (
            <button onClick={() => void retry(row._id)} className="ml-3 rounded border border-emerald-500/40 px-2 py-1 text-xs text-emerald-300">Retry activation</button>
          )}</>
        )} />
        <AdminTable title="Payments" rows={data.payments} render={(row: any) => (
          <>{row.providerPaymentId || 'Pending ID'} · {row.status}{row.status === 'refund_pending' || row.status === 'refunded' ? ` · ${row.status}` : ''}</>
        )} />
        <AdminTable title="Webhook failures" rows={data.webhookFailures} render={(row: any) => <>{row.eventType} · {row.status}</>} />
        <AdminTable title="Support tickets" rows={data.supportTickets} render={(row: any) => <>{row.reference} · {row.status}</>} />
      </div>
      <AdminTable title="Subscription / activation history" rows={data.audits} render={(row: any) => <>{row.action} · {row.targetId}</>} />
    </section>
  );
}

function AdminTable({ title, rows, render }: { title: string; rows: any[]; render: (row: any) => React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 p-4">
      <h4 className="mb-3 text-sm font-semibold text-white">{title} <span className="text-slate-500">({rows?.length || 0})</span></h4>
      <div className="max-h-48 space-y-2 overflow-auto">
        {rows?.length ? rows.map((row) => <div key={row._id} className="rounded-lg border border-slate-800 p-2 text-xs text-slate-300">{render(row)}</div>) : <p className="text-xs text-slate-500">None</p>}
      </div>
    </div>
  );
}
