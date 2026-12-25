'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminRequest } from '@/lib/api';
import { useLive } from '@/lib/useLive';

const card = 'rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-lg';
const field = 'rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100';
const colors = ['#10b981', '#f59e0b', '#06b6d4', '#a855f7', '#f43f5e'];
const tip = { contentStyle: { backgroundColor: '#0f172a', border: '1px solid #334155' }, itemStyle: { color: '#e2e8f0' }, labelStyle: { color: '#e2e8f0' } };
const money = (v: number) => `$${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function Panel({ title, empty, children }: { title: string; empty?: boolean; children: React.ReactElement }) {
  return (
    <div className={card}>
      <p className="mb-2 text-sm font-bold text-white">{title}</p>
      <div className="h-56">
        {empty ? <p className="pt-20 text-center text-sm text-slate-400">No transfers match these filters.</p> : <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>}
      </div>
    </div>
  );
}

export function TransferOverview() {
  const [filters, setFilters] = useState({ dateRange: 'all', corridor: 'all', status: 'all', enterprise: 'all' });
  const [result, setResult] = useState<{ key: string; data: any } | null>(null);
  const [error, setError] = useState('');
  const key = new URLSearchParams(filters).toString();
  useLive(async () => {
    try {
      const res = await adminRequest(`/admin/transfer-analytics?${key}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Unable to load transfer analytics.');
      setResult({ key, data: json.data });
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load transfer analytics.');
    }
  }, [key]);
  const data = result?.data;

  const select = (name: keyof typeof filters, options: string[][]) => (
    <select aria-label={name} className={field} value={filters[name]} onChange={(e) => setFilters((f) => ({ ...f, [name]: e.target.value }))}>
      {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
  );
  const trend = (title: string, dataKey: string, color: string) => (
    <Panel title={title} empty={data.monthly.every((m: any) => !m[dataKey])}>
      <LineChart data={data.monthly}>
        <CartesianGrid stroke="#1e293b" />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} width={70} />
        <Tooltip {...tip} formatter={(v) => money(Number(v))} />
        <Line dataKey={dataKey} stroke={color} strokeWidth={2} />
      </LineChart>
    </Panel>
  );

  return (
    <div className="space-y-4 p-6">
      <div>
        <h1 className="text-xl font-bold text-white">Transfer Overview</h1>
        <p className="text-sm text-slate-400">Transfers executed through the Remittance Router. Subscription payments are not included.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {select('dateRange', [['all', 'All time'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['1y', 'Last year']])}
        {select('corridor', [['all', 'All corridors'], ...(data?.options.corridors || []).map((c: string) => [c, c])])}
        {select('status', [['all', 'All statuses'], ['SETTLED', 'Settled'], ['IN_CLEARING', 'In clearing'], ['FAILED', 'Failed']])}
        {select('enterprise', [['all', 'All enterprises'], ...(data?.options.enterprises || []).map((e: any) => [e.id, e.name])])}
      </div>
      {error && <p role="alert" className="rounded-xl border border-rose-500/50 bg-rose-950/80 p-3 text-sm text-rose-300">{error}</p>}
      {result?.key !== key ? <p className="text-sm text-slate-400">Loading…</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[['Total Enterprises', data.kpis.totalEnterprises], ['Active Enterprises', data.kpis.activeEnterprises], ['Total Transactions', data.kpis.totalTransactions], ['Executed Transactions', data.kpis.successfulTransactions],
              ['Total Volume Routed (USD)', money(data.kpis.volumeUSD)], ['Platform Revenue (USD)', money(data.kpis.revenueUSD)], ['Customer Savings (USD)', money(data.kpis.savingsUSD)], ['Active Corridors', data.kpis.activeCorridors]].map(([label, value]) => (
              <div key={label} className={card}>
                <p className="text-xs text-slate-400">{label}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-white">{value}</p>
              </div>
            ))}
          </div>
          {data.unconvertedCurrencies.length > 0 && <p className="text-xs text-amber-300">No exchange rate for {data.unconvertedCurrencies.join(', ')}; those amounts are left out of USD totals.</p>}
          <div className="grid gap-3 xl:grid-cols-3">
            <Panel title="Transaction Status" empty={!data.statusBreakdown.length}>
              <PieChart>
                <Pie data={data.statusBreakdown} dataKey="value" nameKey="name" outerRadius={75} label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(1)}%`}>
                  {data.statusBreakdown.map((row: any, i: number) => <Cell key={row.name} fill={colors[i % colors.length]} />)}
                </Pie>
                <Tooltip {...tip} />
              </PieChart>
            </Panel>
            {trend('Transaction Volume Trend (USD)', 'volume', '#10b981')}
            <Panel title="Top Currency Corridors by Volume" empty={!data.topCorridors.length}>
              <BarChart data={data.topCorridors} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={70} />
                <Tooltip {...tip} cursor={false} formatter={(v) => money(Number(v))} />
                <Bar dataKey="volume" fill="#06b6d4" />
              </BarChart>
            </Panel>
            {trend('Monthly Platform Revenue (USD)', 'revenue', '#a855f7')}
            {trend('Customer Savings Trend (USD)', 'savings', '#f59e0b')}
            <div className={card}>
              <p className="mb-2 text-sm font-bold text-white">Operational Health & Alerts</p>
              {[['In clearing', data.health.inClearing, 'border-amber-500'], ['Failed transactions', data.health.failed, 'border-rose-500'], ['Past delivery estimate', data.health.slaOverdue, 'border-orange-500'], ['Disabled rails', data.health.disabledRails, 'border-red-600']].map(([label, value, border]) => (
                <div key={label} className={`mb-2 flex items-center justify-between rounded-lg border-l-4 bg-slate-800/60 px-3 py-3 text-sm text-slate-200 ${border}`}>
                  <span>{label}</span>
                  <span className="rounded-full bg-slate-700 px-3 py-0.5 font-bold text-white">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
