'use client';

import { useState } from 'react';
import { apiJson } from '@/lib/api';
import { useLive } from '@/lib/useLive';

const card = 'rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2';
const field = 'w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100';
const button = 'rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40';
const badge: Record<string, string> = {
  IN_CLEARING: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  SETTLED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  CANCELLED: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};
const message = (e: unknown) => (e instanceof Error ? e.message : 'Request failed.');

// The signed-in user's own transfers and support requests.
export function MyRecords() {
  const [rows, setRows] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const shown = rows.filter((r) => (status === 'all' || r.status === status) && `${r.referenceNumber} ${r.routingDecision?.selectedRailName}`.toLowerCase().includes(search.toLowerCase()));
  const report = (reference: string) => {
    setSubject(`Issue with ${reference}`);
    document.getElementById('support-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('support-message')?.focus({ preventScroll: true });
  };
  const load = async () => {
    try {
      const [t, s] = await Promise.all([apiJson('/transfers?limit=50'), apiJson('/payments/support')]);
      setRows(t.data);
      setTickets(s.tickets);
    } catch (e) {
      setNote(message(e));
    }
  };
  useLive(load, [], 30000);
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      setNote(done);
      await load();
    } catch (e) {
      setNote(message(e));
    }
  };

  return (
    <div className="space-y-4">
      {note && <p role="status" className="rounded-xl border border-purple-500/50 bg-purple-950/80 p-3 text-sm text-purple-200">{note}</p>}
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-white">My transfer records <span className="font-normal text-slate-400">({shown.length})</span></p>
          <div className="flex gap-2">
            <input aria-label="Search records" className={`${field} !w-56`} placeholder="Search reference or rail" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Filter by status" className={`${field} !w-40`} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="IN_CLEARING">In clearing</option>
              <option value="SETTLED">Settled</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
        <div className="max-h-96 overflow-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[820px] text-left text-sm text-slate-200">
            <thead className="sticky top-0 bg-slate-800 text-xs uppercase tracking-wider text-slate-400">
              <tr>{['Reference', 'Amount', 'Rail', 'Savings', 'Status', 'Actions'].map((h) => <th key={h} className={`px-4 py-3 ${h === 'Amount' || h === 'Savings' || h === 'Actions' ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {!shown.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No records found.</td></tr>}
              {shown.map((r) => (
                <tr key={r._id} className="hover:bg-slate-800/50">
                  <td className="px-4 py-3"><p className="font-mono text-xs">{r.referenceNumber}</p><p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</p></td>
                  <td className="px-4 py-3 text-right"><p className="font-mono">{r.sourceAmount.toLocaleString()} {r.sourceCurrency}</p><p className="text-xs text-slate-500">to {r.targetCurrency}</p></td>
                  <td className="px-4 py-3">{r.routingDecision?.selectedRailName}</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-300">{Number(r.pricingBreakdown?.savedAmountSourceCurrency || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} {r.sourceCurrency}</td>
                  <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${badge[r.status] || 'border-slate-700 text-slate-300'}`}>{String(r.status).replace('_', ' ')}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" className="mr-3 text-xs text-purple-300 hover:underline" onClick={() => report(r.referenceNumber)}>Report issue</button>
                    {['INITIATED', 'IN_CLEARING'].includes(r.status) && (
                      <button type="button" className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/20" onClick={() => window.confirm(`Cancel ${r.referenceNumber}? It will be removed from your totals.`) && run(() => apiJson(`/transfers/${r._id}/cancel`, 'PATCH'), 'Record cancelled.')}>Cancel record</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div id="support-form" className={card}>
        <p className="text-sm font-bold text-white">Treasury & Billing Support</p>
        <input className={field} placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <textarea id="support-message" className={field} placeholder="Describe the problem. For plan refunds, include the payment date." value={body} onChange={(e) => setBody(e.target.value)} />
        <button type="button" className={button} disabled={!subject.trim() || !body.trim()} onClick={() => run(async () => { await apiJson('/payments/support', 'POST', { subject, message: body }); setSubject(''); setBody(''); }, 'Request sent.')}>Send request</button>
        {tickets.map((t) => (
          <div key={t._id} className="border-t border-slate-800 pt-2 text-xs text-slate-300">
            <b>{t.reference}</b> · {t.subject}{t.priority === 'priority' ? ' · Priority queue' : ''} · <span className="text-emerald-300">{t.status}</span>
            {t.adminReply && <p className="text-slate-400">Reply: {t.adminReply}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Ticket({ ticket, onSaved }: { ticket: any; onSaved: () => Promise<void> }) {
  const [reply, setReply] = useState<string>(ticket.adminReply || '');
  const [status, setStatus] = useState<string>(ticket.status);
  const [note, setNote] = useState('');
  const save = async () => {
    try {
      await apiJson(`/admin/tickets/${ticket._id}`, 'PATCH', { status, adminReply: reply });
      setNote('Saved.');
      await onSaved();
    } catch (e) {
      setNote(message(e));
    }
  };
  return (
    <div className={card}>
      <p className="text-sm font-bold text-white">{ticket.reference} · {ticket.subject}</p>
      <p className="text-xs text-slate-400">{ticket.userId?.email} · {ticket.priority} priority</p>
      <p className="text-sm text-slate-200">{ticket.message}</p>
      <textarea className={field} placeholder="Reply to user" value={reply} onChange={(e) => setReply(e.target.value)} />
      <div className="flex items-center gap-2">
        <select aria-label="Ticket status" className={`${field} !w-48`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
        </select>
        <button type="button" className={button} onClick={save}>Save</button>
        <span className="text-xs text-slate-400">{note}</span>
      </div>
    </div>
  );
}

export function AdminSupport() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [issues, setIssues] = useState<any>({});
  const [filter, setFilter] = useState('unresolved');
  const [error, setError] = useState('');
  const load = async () => {
    try {
      const [t, i] = await Promise.all([apiJson('/admin/tickets'), apiJson('/admin/issues?limit=25')]);
      setTickets(t.data);
      setIssues(i.data);
      setError('');
    } catch (e) {
      setError(message(e));
    }
  };
  useLive(load, [], 30000);
  const failures = [
    ...(issues.failedTransfers || []).map((r: any) => [r._id, `Rail transfer ${r.referenceNumber}`]),
    ...(issues.failedPayments || []).map((r: any) => [r._id, `Subscription payment ${r.providerPaymentId || r._id} (${r.status})`]),
    ...(issues.failedWebhooks || []).map((r: any) => [r._id, `Webhook ${r.eventType}`]),
  ];
  const shown = tickets.filter((t) => filter === 'all' || (filter === 'unresolved' ? t.status !== 'resolved' : t.status === filter));
  return (
    <div className="space-y-4 p-6">
      <h1 className="text-xl font-bold text-white">Exceptions & Risk Monitoring</h1>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className={card}>
        <p className="text-sm font-bold text-white">System errors ({failures.length})</p>
        {failures.map(([id, label]) => <p key={id} className="text-xs text-rose-300">{label}</p>)}
      </div>
      <select aria-label="Filter tickets" className={`${field} !w-56`} value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="unresolved">Unresolved tickets</option>
        <option value="resolved">Resolved tickets</option>
        <option value="all">All tickets</option>
      </select>
      {!shown.length && <p className="text-sm text-slate-400">No tickets here.</p>}
      {shown.map((t) => <Ticket key={t._id} ticket={t} onSaved={load} />)}
    </div>
  );
}
