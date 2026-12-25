'use client';

import { useState } from 'react';
import { AlertCircle, Info, Save, ToggleLeft, ToggleRight } from 'lucide-react';
import { useLive } from '@/lib/useLive';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { createAdminCorridor, fetchAdminOverview, fetchAdminUsers, adminRequest, updateAdminRailConfig, updateAdminUserPlan } from '@/lib/api';

const card = 'rounded-2xl border border-slate-800 bg-slate-900 shadow-lg';
const accents = ['text-purple-400', 'text-emerald-400', 'text-cyan-400', 'text-white'];
const field = 'rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-500';
const button = 'inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-2 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-40';
const money = (value: unknown) => `$${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const message = (error: unknown) => (error instanceof Error ? error.message : 'Request failed.');

function Stats({ items }: { items: Array<[string, string | number, string?]> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value, hint], i) => (
        <div key={label} className={`${card} p-5`}>
          <p className="text-xs text-slate-400">{label}</p>
          <p className={`mt-1 font-mono text-2xl font-bold ${accents[i % 4]}`}>{value}</p>
          {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
        </div>
      ))}
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[][] }) {
  return (
    <select aria-label={label} className={field} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}

function Table({ headers, children, empty }: { headers: string[]; children: React.ReactNode[]; empty: string }) {
  return (
    <div className={`${card} overflow-x-auto`}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-slate-800/60 text-xs uppercase tracking-wider text-slate-400">
          <tr>{headers.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {children.length ? children : <tr><td colSpan={headers.length} className="px-4 py-8 text-center text-slate-400">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Notice({ note, onClose }: { note: { text: string; error?: boolean } | null; onClose: () => void }) {
  if (!note) return null;
  const Icon = note.error ? AlertCircle : Info;
  return (
    <div role={note.error ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border p-4 shadow-xl ${note.error ? 'border-rose-500/50 bg-rose-950/80 text-rose-300' : 'border-purple-500/50 bg-purple-950/80 text-purple-200'}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-semibold">{note.error ? 'Admin Action Failed' : 'Admin Control Notification'}</p>
        <p className="mt-1 text-xs">{note.text}</p>
      </div>
      <button type="button" onClick={onClose} className="px-2 py-1 text-xs font-medium">Dismiss</button>
    </div>
  );
}

export function PlatformSummary() {
  const [data, setData] = useState<any>(null);
  const [subs, setSubs] = useState<any>(null);
  const [error, setError] = useState('');
  useLive(async () => {
    try {
      const [overview, res] = await Promise.all([fetchAdminOverview(), adminRequest('/admin/subscription-overview')]);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Unable to load subscription data.');
      setData(overview);
      setSubs(json.data);
      setError('');
    } catch (e) {
      setError(message(e));
    }
  }, [], 20000);
  if (!data) return <p className="text-sm text-slate-400">{error || 'Loading platform summary…'}</p>;
  return (
    <div className="space-y-3">
      {error && <Notice note={{ text: error, error: true }} onClose={() => setError('')} />}
      <h2 className="text-sm font-bold text-white">Platform and rail transfers</h2>
      <Stats items={[
        ['Rail Revenue (Profit Split)', money(data.totalPlatformRevenueUSD), 'From executed transfers'],
        ['Executed Transfer Volume', money(data.totalVolumeUSD), `${data.totalTransfers} executed • ${data.pendingTransfers ?? 0} in clearing`],
        ['Corporate Enterprise Accounts', `${data.totalUsers} Accounts`, `${data.retainerClientsCount} on $2k Retainer • ${data.bpsClientsCount} on Profit Split`],
        ['Active Corridors & System Health', `${data.activeCorridorsCount} Corridors`, `Status: ${data.systemHealth?.status} (RAM: ${data.systemHealth?.memoryRssMb}MB)`],
      ]} />
      <h2 className="pt-2 text-sm font-bold text-white">Subscription and plan payments</h2>
      <Stats items={[
        ['Subscription Revenue', money(subs?.grossRevenue)],
        ['MRR', money(subs?.mrr)],
        ['Successful Payments', subs?.successfulPayments ?? 0],
        ['Failed Payments', subs?.failedPayments ?? 0],
      ]} />
    </div>
  );
}

export function RailTuner({ corridors, onChanged }: { corridors: any[]; onChanged: () => Promise<void> }) {
  const [selected, setSelected] = useState('USD-EUR');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  // Unsaved edits are kept apart from server data so auto-refresh cannot overwrite them.
  const [drafts, setDrafts] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState('');
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const feed = corridors.find((c) => c.corridor === selected) || corridors[0];
  const rails: any[] = feed?.rails || [];
  const categories: string[] = Array.from(new Set(rails.map((r) => String(r.railType || ''))));
  const visible = rails.filter((r) =>
    (category === 'all' || String(r.railType) === category) &&
    (status === 'all' || (status === 'active') === Boolean(r.isActive)));
  const active = rails.filter((r) => r.isActive);
  const lowest = (key: string) => (active.length ? Math.min(...active.map((r) => Number(r[key]))) : null);
  const keyOf = (rail: any) => `${feed.corridor}:${rail.railId}`;
  const edit = (rail: any, patch: object) => setDrafts((d) => ({ ...d, [keyOf(rail)]: { ...d[keyOf(rail)], ...patch } }));

  const save = async (rail: any) => {
    const next = { ...rail, ...drafts[keyOf(rail)] };
    setSaving(rail.railId);
    setNote(null);
    try {
      await updateAdminRailConfig({
        corridor: feed.corridor,
        railId: rail.railId,
        spreadBps: Number(next.spreadBps),
        fixedFee: Number(next.fixedFee),
        percentageFee: Number(next.percentageFee),
        estimatedHours: Number(next.estimatedHours),
        isActive: Boolean(next.isActive),
      });
      await onChanged();
      setDrafts((d) => { const copy = { ...d }; delete copy[keyOf(rail)]; return copy; });
      setNote({ text: `Successfully updated ${rail.name} on corridor ${feed.corridor}.` });
    } catch (e) {
      setNote({ text: message(e), error: true });
    } finally {
      setSaving('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Select label="Corridor" value={feed?.corridor || ''} onChange={setSelected} options={corridors.map((c) => [c.corridor, `${c.corridor} (Mid: ${c.midMarketRate})`])} />
        <Select label="Rail category" value={category} onChange={setCategory} options={[['all', 'All categories'], ...categories.map((c) => [c, c])]} />
        <Select label="Rail status" value={status} onChange={setStatus} options={[['all', 'All rails'], ['active', 'Active'], ['disabled', 'Disabled']]} />
      </div>
      <Stats items={[
        ['Active Rails', `${active.length} / ${rails.length}`],
        ['Lowest Spread', lowest('spreadBps') === null ? '—' : `${lowest('spreadBps')} bps`],
        ['Lowest Fixed Fee', lowest('fixedFee') === null ? '—' : money(lowest('fixedFee'))],
        ['Fastest Delivery', lowest('estimatedHours') === null ? '—' : `${lowest('estimatedHours')} h`],
      ]} />
      <div className={`${card} h-56 p-3`}>
        <p className="text-xs font-bold text-slate-200">Spread by rail (bps)</p>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={visible} layout="vertical" margin={{ left: 40 }}>
            <XAxis type="number" tick={{ fontSize: 10 }} />
            <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 10 }} />
            <Tooltip cursor={false} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
            <Bar dataKey="spreadBps" name="Spread (bps)" fill="#10b981" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Notice note={note} onClose={() => setNote(null)} />
      <Table headers={['Rail network', 'Category', 'Spread (bps)', 'Fixed fee ($)', 'SLA (hours)', 'Kill-switch', 'Apply']} empty="No rails match these filters.">
        {visible.map((rail) => {
          const next = { ...rail, ...drafts[keyOf(rail)] };
          return (
            <tr key={keyOf(rail)}>
              <td className="px-4 py-3 font-semibold">{rail.name}</td>
              <td className="px-4 py-3 text-xs text-slate-400">{rail.railType}</td>
              {['spreadBps', 'fixedFee', 'estimatedHours'].map((key) => (
                <td key={key} className="px-4 py-3">
                  <input type="number" min="0" step="any" aria-label={`${rail.name} ${key}`} className={`${field} w-24`} value={next[key]} onChange={(e) => edit(rail, { [key]: e.target.value })} />
                </td>
              ))}
              <td className="px-4 py-3">
                <button type="button" role="switch" aria-checked={Boolean(next.isActive)} aria-label={`${rail.name} kill switch`} onClick={() => edit(rail, { isActive: !next.isActive })} className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold ${next.isActive ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'}`}>
                  {next.isActive ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                  {next.isActive ? 'Active Rail' : 'Disabled'}
                </button>
              </td>
              <td className="px-4 py-3">
                <button type="button" className={button} disabled={!drafts[keyOf(rail)] || saving === rail.railId} onClick={() => save(rail)}><Save className="h-3.5 w-3.5" />Save</button>
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

export function ClientAccounts() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [model, setModel] = useState('all');
  const [status, setStatus] = useState('all');
  const [saving, setSaving] = useState('');
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const load = () => fetchAdminUsers().then((data: any[]) => setUsers(data)).catch((e) => setNote({ text: message(e), error: true }));
  useLive(load);

  const idOf = (u: any) => u._id || u.id;
  const planOf = (u: any) => u.pricingPlan || 'basis_point_split';
  const retainers = users.filter((u) => planOf(u) === 'fixed_retainer').length;
  const visible = users.filter((u) =>
    `${u.companyName || u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()) &&
    (model === 'all' || planOf(u) === model) &&
    (status === 'all' || (status === 'active') === (u.isActive !== false)));

  const changePlan = async (user: any, pricingPlan: string) => {
    if (!window.confirm(`Change the billing model for ${user.email}?`)) return;
    setSaving(idOf(user));
    setNote(null);
    try {
      await updateAdminUserPlan(idOf(user), { pricingPlan, basisPointSplitRate: user.basisPointSplitRate || 20 });
      await load();
      setNote({ text: `Billing model updated for ${user.email}.` });
    } catch (e) {
      setNote({ text: message(e), error: true });
    } finally {
      setSaving('');
    }
  };

  return (
    <div className="space-y-4">
      <Stats items={[
        ['Accounts', users.length],
        ['Active', users.filter((u) => u.isActive !== false).length],
        ['$2,000/mo Retainer', retainers],
        ['Profit Split', users.length - retainers],
      ]} />
      <div className="flex flex-wrap gap-2">
        <input className={`${field} w-72`} placeholder="Search company or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select label="Monetization model" value={model} onChange={setModel} options={[['all', 'All models'], ['fixed_retainer', 'Flat retainer'], ['basis_point_split', 'Profit split']]} />
        <Select label="Account status" value={status} onChange={setStatus} options={[['all', 'All statuses'], ['active', 'Active'], ['paused', 'Paused']]} />
      </div>
      <Notice note={note} onClose={() => setNote(null)} />
      <Table headers={['Client company & email', 'User role', 'Monetization model', 'Profit split cut', 'Status']} empty="No accounts match these filters.">
        {visible.map((user) => (
          <tr key={idOf(user)}>
            <td className="px-4 py-3"><p className="font-semibold">{user.companyName || user.name}</p><p className="text-xs text-slate-400">{user.email}</p></td>
            <td className="px-4 py-3"><span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${user.role === 'admin' ? 'border-purple-500/40 bg-purple-500/20 text-purple-300' : 'border-slate-700 bg-slate-800 text-slate-300'}`}>{String(user.role || '').replace('_', ' ')}</span></td>
            <td className="px-4 py-3">
              <select aria-label={`Billing model for ${user.email}`} className={field} disabled={saving === idOf(user)} value={planOf(user)} onChange={(e) => changePlan(user, e.target.value)}>
                <option value="basis_point_split">Basis Point Profit Split</option>
                <option value="fixed_retainer">$2,000/mo Flat Retainer</option>
              </select>
            </td>
            <td className="px-4 py-3 text-emerald-300">{user.basisPointSplitRate || 20}% of savings</td>
            <td className="px-4 py-3"><span className={`rounded border px-2 py-0.5 text-xs font-bold ${user.isActive !== false ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-amber-500/30 bg-amber-500/10 text-amber-400'}`}>{user.isActive !== false ? 'Active' : 'Paused'}</span></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

export function CorridorManager({ corridors, onChanged }: { corridors: any[]; onChanged: () => Promise<void> }) {
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ source: 'USD', target: '', rate: '' });
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const valid = /^[A-Z]{3}$/.test(form.source) && /^[A-Z]{3}$/.test(form.target) && form.source !== form.target && Number(form.rate) > 0;
  const visible = corridors.filter((c) => c.corridor.includes(search.toUpperCase()));

  const create = async () => {
    setSaving(true);
    setNote(null);
    try {
      await createAdminCorridor({ sourceCurrency: form.source, targetCurrency: form.target, midMarketRate: Number(form.rate) });
      await onChanged();
      setNote({ text: `Provisioned new corridor ${form.source}-${form.target}.` });
      setForm({ source: 'USD', target: '', rate: '' });
    } catch (e) {
      setNote({ text: message(e), error: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`${card} p-4`}>
        <h2 className="text-sm font-bold text-white">Provision New Currency Corridor</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {([['source', 'Source currency'], ['target', 'Target currency'], ['rate', 'Base mid-market rate']] as const).map(([key, label]) => (
            <label key={key} className="text-xs text-slate-400">
              {label}
              <input className={`${field} mt-1 block w-44`} type={key === 'rate' ? 'number' : 'text'} maxLength={3} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value.toUpperCase() }))} />
            </label>
          ))}
          <button type="button" className={button} disabled={!valid || saving} onClick={create}>Provision Corridor Rails</button>
        </div>
        <div className="mt-3 empty:hidden"><Notice note={note} onClose={() => setNote(null)} /></div>
      </div>
      <input className={`${field} w-64`} placeholder="Filter corridors, e.g. INR" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Table headers={['Corridor', 'Mid-rate', 'Rails', 'Active', 'Lowest active spread']} empty="No corridors found.">
        {visible.map((c) => {
          const active = (c.rails || []).filter((r: any) => r.isActive);
          return (
            <tr key={c.corridor}>
              <td className="px-4 py-3 font-semibold">{c.corridor}</td>
              <td className="px-4 py-3">{c.midMarketRate}</td>
              <td className="px-4 py-3">{c.rails?.length || 0}</td>
              <td className="px-4 py-3">{active.length}</td>
              <td className="px-4 py-3">{active.length ? `${Math.min(...active.map((r: any) => r.spreadBps))} bps` : '—'}</td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
