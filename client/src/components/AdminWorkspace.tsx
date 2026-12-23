'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import { adminRequest } from '@/lib/api';
import { PaymentAdminPanel } from '@/components/PaymentAdminPanel';

type Section =
  | 'overview'
  | 'router'
  | 'subscriptions'
  | 'paymentRail'
  | 'enterprises'
  | 'financial'
  | 'fxAnalytics'
  | 'issues'
  | 'system'
  | 'supplierPartner'
  | 'savingsAudit';

const NAV: Array<{ id: Section; label: string }> = [
  { id: 'overview', label: 'Business Overview' },
  { id: 'router', label: 'Transaction Operations' },
  { id: 'paymentRail', label: 'Payment Rail Performance' },
  { id: 'enterprises', label: 'Enterprise Management' },
  { id: 'financial', label: 'Financial Performance' },
  { id: 'fxAnalytics', label: 'FX & Corridor Analytics' },
  { id: 'issues', label: 'Exceptions & Risk Monitoring' },
  { id: 'system', label: 'System & Administration' },
  { id: 'supplierPartner', label: 'Supplier & Partner Management' },
  { id: 'savingsAudit', label: 'Savings & Profit-Split Audit' },
];

async function adminFetch(path: string) {
  const response = await adminRequest(`/admin${path}`);
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load admin data.');
  return json;
}

const DEMO_STATUS = [
  { name: 'Successful', value: 95, color: '#16c784' },
  { name: 'Pending', value: 2.6, color: '#f6c945' },
  { name: 'Failed', value: 1.8, color: '#ef4444' },
  { name: 'Cancelled', value: 0.6, color: '#2563eb' },
];
const MONTHLY_VOLUME = [
  { month: 'Jul', value: 600 }, { month: 'Aug', value: 720 }, { month: 'Sep', value: 680 },
  { month: 'Oct', value: 760 }, { month: 'Nov', value: 790 }, { month: 'Dec', value: 860 },
];
const CORRIDORS = [
  { name: 'USD to INR', value: 150 }, { name: 'EUR to INR', value: 118 },
  { name: 'GBP to INR', value: 86 }, { name: 'USD to PHP', value: 74 },
  { name: 'EUR to USD', value: 62 }, { name: 'Other Corridors', value: 48 },
];
const MONTHLY_REVENUE = [
  { month: 'Jul', value: 9 }, { month: 'Aug', value: 11 }, { month: 'Sep', value: 10.7 },
  { month: 'Oct', value: 13 }, { month: 'Nov', value: 15 }, { month: 'Dec', value: 18.75 },
];
const SAVINGS = [
  { month: 'Jul', value: 38 }, { month: 'Aug', value: 46 }, { month: 'Sep', value: 43 },
  { month: 'Oct', value: 58 }, { month: 'Nov', value: 72 }, { month: 'Dec', value: 92 },
];

export function AdminWorkspace() {
  const [section, setSection] = useState<Section>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [routerTransactions, setRouterTransactions] = useState<any[]>([]);
  const [subscriptionTransactions, setSubscriptionTransactions] = useState<any>({ subscriptions: [], payments: [] });
  const [clients, setClients] = useState<any[]>([]);
  const [enterprises, setEnterprises] = useState<any[]>([]);
  const [corridors, setCorridors] = useState<any[]>([]);
  const [issues, setIssues] = useState<any>({});
  const [audits, setAudits] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [routerSearch, setRouterSearch] = useState('');
  const [subscriptionSearch, setSubscriptionSearch] = useState('');
  const [issueSearch, setIssueSearch] = useState('');
  const [error, setError] = useState('');
  const [subscriptionOverview, setSubscriptionOverview] = useState<any>(null);
  const [filters, setFilters] = useState({ dateRange: 'all', corridor: 'all', status: 'all', enterprise: 'all' });

  useEffect(() => {
    const syncSectionFromHash = () => {
      const hash = new URL(window.location.href).hash;
      const match = hash.match(/adminSection=([^&]+)/);
      if (match) setSection(decodeURIComponent(match[1]) as Section);
    };
    syncSectionFromHash();
    window.addEventListener('popstate', syncSectionFromHash);
    window.addEventListener('hashchange', syncSectionFromHash);
    return () => {
      window.removeEventListener('popstate', syncSectionFromHash);
      window.removeEventListener('hashchange', syncSectionFromHash);
    };
  }, [filters]);

  const refreshAdminData = async () => {
    const query = new URLSearchParams({
      dateRange: filters.dateRange,
      corridor: filters.corridor,
      status: filters.status,
      enterprise: filters.enterprise,
    }).toString();
    const [overview, router, billing, enterpriseData, corridorData, issueData, auditData, subscriptionData] = await Promise.all([
      adminFetch('/dashboard'), adminFetch('/transactions/router?limit=25'),
      adminFetch('/transactions/subscriptions?limit=25'), adminFetch('/enterprises'),
      adminFetch('/corridors'), adminFetch('/issues'), adminFetch('/audit'),
      adminFetch(`/subscription-overview?${query}`),
    ]);
    setDashboard(overview.data);
    setSubscriptionOverview(subscriptionData.data);
    setRouterTransactions(router.data || []);
    setSubscriptionTransactions({ subscriptions: billing.subscriptions || [], payments: billing.payments || [] });
    setEnterprises(enterpriseData.data || []);
    setCorridors(corridorData.data || []);
    setIssues(issueData.data || {});
    setAudits(auditData.data || []);
  };

  useEffect(() => {
    void (async () => {
      try {
        await refreshAdminData();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load admin data.');
      }
    })();
  }, [filters]);

  // Restart the timer when filters change so it never refreshes with stale values.
  // 60s keeps this well under the API limit of 300 requests per 15 minutes.
  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshAdminData().catch(() => undefined);
    }, 60000);
    return () => window.clearInterval(interval);
  }, [filters]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void adminFetch(`/clients?limit=25&search=${encodeURIComponent(search)}`).then((r) => setClients(r.data || [])).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void adminFetch(`/transactions/router?limit=25&search=${encodeURIComponent(routerSearch)}`).then((r) => setRouterTransactions(r.data || [])).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [routerSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void adminFetch(`/transactions/subscriptions?limit=25&search=${encodeURIComponent(subscriptionSearch)}`).then((r) => setSubscriptionTransactions({ subscriptions: r.subscriptions || [], payments: r.payments || [] })).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [subscriptionSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void adminFetch(`/issues?limit=25&search=${encodeURIComponent(issueSearch)}`).then((r) => setIssues(r.data || {})).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [issueSearch]);

  const liveOrDemoKPIs = useMemo<Array<[string, string | number]>>(() => [
    ['Total Registered Enterprises', subscriptionOverview?.totalRegisteredEnterprises ?? 0],
    ['Active Enterprises', subscriptionOverview?.activeEnterprises ?? 0],
    ['Total Subscribers', subscriptionOverview?.totalSubscribers ?? 0],
    ['Active Paid Subscriptions', subscriptionOverview?.activePaidSubscriptions ?? 0],
    ['Total Subscription Revenue', `$${Number(subscriptionOverview?.grossRevenue || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`],
    ['Successful Subscription Payments', subscriptionOverview?.successfulPayments ?? 0],
    ['Failed Subscription Payments', subscriptionOverview?.failedPayments ?? 0],
    ['Monthly Recurring Revenue (MRR)', `$${Number(subscriptionOverview?.mrr || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`],
  ], [subscriptionOverview]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full bg-slate-950 text-slate-100">
      <aside className="hidden h-[calc(100vh-4rem)] w-[220px] shrink-0 flex-col border-r border-slate-800 bg-slate-900 px-4 py-5 lg:flex">
        <div className="mb-5 text-[18px] font-bold leading-tight text-white">Cross-Border FX</div>
        <nav className="flex flex-col gap-1 overflow-y-auto" aria-label="Admin sections">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                const url = new URL(window.location.href);
                url.hash = `adminSection=${encodeURIComponent(item.id)}`;
                window.history.pushState({}, '', url);
              }}
              className={`rounded-lg border-l-2 px-3 py-2.5 text-left text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                section === item.id ? 'border-emerald-400 bg-emerald-500/10 text-emerald-300' : 'border-transparent text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto bg-slate-950">
        <div className="lg:hidden border-b border-slate-800 bg-slate-900 p-3">
          <select value={section} onChange={(e) => setSection(e.target.value as Section)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100">
            {NAV.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
        {section === 'financial' ? (
          <div className="p-6"><PaymentAdminPanel /></div>
        ) : section === 'overview' ? (
          <Overview kpis={liveOrDemoKPIs} subscriptionOverview={subscriptionOverview} filters={filters} setFilters={setFilters} enterprises={enterprises} />
        ) : (
          <FunctionalSection
            section={section}
            routerTransactions={routerTransactions}
            subscriptionTransactions={subscriptionTransactions}
            clients={clients}
            enterprises={enterprises}
            corridors={corridors}
            issues={issues}
            audits={audits}
            search={section === 'router' ? routerSearch : section === 'subscriptions' ? subscriptionSearch : section === 'issues' ? issueSearch : search}
            setSearch={section === 'router' ? setRouterSearch : section === 'subscriptions' ? setSubscriptionSearch : section === 'issues' ? setIssueSearch : setSearch}
          />
        )}
      </main>
      {error && <div className="fixed bottom-3 right-3 max-w-sm rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
    </div>
  );
}

function Overview({
  kpis,
  subscriptionOverview,
  filters,
  setFilters,
  enterprises,
}: {
  kpis: Array<[string, string | number]>;
  subscriptionOverview: any;
  filters: { dateRange: string; corridor: string; status: string; enterprise: string };
  setFilters: React.Dispatch<React.SetStateAction<{ dateRange: string; corridor: string; status: string; enterprise: string }>>;
  enterprises: any[];
}) {
  const paymentStatus = (subscriptionOverview?.paymentStatus || []).map((item: any, index: number) => ({
    ...item,
    color: ['#16c784', '#f6c945', '#ef4444', '#2563eb'][index],
  }));
  const monthly = subscriptionOverview?.monthly || [];
  return (
    <div className="mx-auto w-full max-w-[1700px] px-5 py-5 xl:px-6">
      <h1 className="text-[18px] font-bold text-white">Cross-Border FX Admin Dashboard Overview</h1>
      <p className="mt-1 text-[11px] text-slate-500">Monitor overall platform performance, transaction activity, revenue, customer savings and operational health.</p>
      <p className="mt-1 text-[9px] text-slate-400">Subscription metrics are sourced from database payment and subscription records.</p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FilterSelect label="Date Range" value={filters.dateRange} onChange={(value) => setFilters((current) => ({ ...current, dateRange: value }))} options={[['all', 'All time'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['1y', 'Last year']]} />
        <FilterSelect label="Currency Corridor" value={filters.corridor} onChange={(value) => setFilters((current) => ({ ...current, corridor: value }))} options={[['all', 'All corridors'], ['USD-INR', 'USD-INR'], ['EUR-INR', 'EUR-INR'], ['GBP-INR', 'GBP-INR'], ['USD-EUR', 'USD-EUR']]} />
        <FilterSelect label="Transaction Status" value={filters.status} onChange={(value) => setFilters((current) => ({ ...current, status: value }))} options={[['all', 'All statuses'], ['successful', 'Successful'], ['pending', 'Pending'], ['failed', 'Failed'], ['refunded', 'Refunded']]} />
        <FilterSelect
          label="Plans / Enterprises"
          value={filters.enterprise}
          onChange={(value) => setFilters((current) => ({ ...current, enterprise: value }))}
          options={[
            ['all', 'All plans & enterprises'],
            ['growth', 'Growth'],
            ['business', 'Business'],
            ['enterprise', 'Enterprise'],
            ...Array.from(new Set(enterprises.map((enterprise) => String(enterprise.companyName || '').trim()).filter(Boolean))).map((company): [string, string] => [company, company]),
          ]}
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-[12px] sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(([label, value]) => (
          <div key={label} className="h-[72px] rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
            <p className="text-[11px] text-slate-400">{label}</p>
            <p className="mt-1 text-[24px] font-bold leading-none text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_1fr]">
        <ChartCard title="Transaction Status" height={190}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={paymentStatus} dataKey="value" nameKey="name" cx="48%" cy="50%" outerRadius={65}>
                {paymentStatus.map((entry: any) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} itemStyle={{ color: '#e2e8f0' }} labelStyle={{ color: '#e2e8f0' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Monthly Subscription Revenue" height={190}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthly.map((point: any) => ({ month: point.month, value: point.revenue }))} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="#1e293b" />
              <XAxis dataKey="month" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} itemStyle={{ color: '#e2e8f0' }} labelStyle={{ color: '#e2e8f0' }} />
              <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Growth vs Business Plan Distribution" height={190}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={(subscriptionOverview?.planDistribution || []).map((item: any) => ({ name: item.plan, value: item.value }))} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 45 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 8 }} width={72} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} itemStyle={{ color: '#e2e8f0' }} labelStyle={{ color: '#e2e8f0' }} />
              <Bar dataKey="value" fill="#3b82a5" barSize={13} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Renewals and Cancellations" height={170}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[
              { name: 'Renewals', value: subscriptionOverview?.renewals || 0 },
              { name: 'Cancellations', value: subscriptionOverview?.cancellations || 0 },
            ]} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="#1e293b" /><XAxis dataKey="name" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 9 }} /><Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} itemStyle={{ color: '#e2e8f0' }} labelStyle={{ color: '#e2e8f0' }} />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Monthly New Subscribers" height={170}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthly.map((point: any) => ({ month: point.month, value: point.subscribers }))} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="#1e293b" /><XAxis dataKey="month" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 9 }} /><Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} itemStyle={{ color: '#e2e8f0' }} labelStyle={{ color: '#e2e8f0' }} />
              <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <OperationalAlerts subscriptionOverview={subscriptionOverview} />
      </div>
    </div>
  );
}

function ChartCard({ title, height, children }: { title: string; height: number; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 px-3 pb-3 pt-3">
      <h2 className="text-[11px] font-bold text-slate-200">{title}</h2>
      <div style={{ height }}>{children}</div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs text-slate-200 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </label>
  );
}

function OperationalAlerts({ subscriptionOverview }: { subscriptionOverview: any }) {
  const alerts = [
    ['Pending Payments', String(subscriptionOverview?.paymentStatus?.find((item: any) => item.name === 'Pending')?.value || 0), '#f59e0b'],
    ['Failed Payments', String(subscriptionOverview?.failedPayments || 0), '#ef4444'],
    ['Refund / Refund Pending', String(subscriptionOverview?.paymentStatus?.find((item: any) => item.name === 'Refunded')?.value || 0), '#fb923c'],
    ['Cancellations', String(subscriptionOverview?.cancellations || 0), '#dc2626'],
  ];
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
      <h2 className="mb-2 text-[11px] font-bold text-slate-200">Operational Health & Alerts</h2>
      <div className="grid gap-2">
        {alerts.map(([label, count, color]) => (
          <div key={label} className="flex h-8 items-center rounded border border-slate-800 pl-2 text-[11px] text-slate-300">
            <span className="mr-2 h-5 w-1" style={{ backgroundColor: color }} />
            <span className="flex-1">{label}</span>
            <span className="mr-2 rounded-full px-2 py-1 text-[9px] font-bold text-white" style={{ backgroundColor: color }}>{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FunctionalSection(props: any) {
  const { section, routerTransactions, subscriptionTransactions, enterprises, corridors, issues, audits, search, setSearch } = props;
  const titles: Record<string, string> = {
    router: 'Transaction Operations',
    subscriptions: 'Subscription Transactions',
    paymentRail: 'Payment Rail Performance',
    enterprises: 'Enterprise Management',
    financial: 'Financial Performance',
    fxAnalytics: 'FX & Corridor Analytics',
    issues: 'Exceptions & Risk Monitoring',
    system: 'System & Administration',
    supplierPartner: 'Supplier & Partner Management',
    savingsAudit: 'Savings & Profit-Split Audit',
  };
  const searchEnabled = ['router', 'subscriptions', 'issues'].includes(section);
  let rows: string[][] = [];
  let headers: string[] = [];
  if (section === 'router') {
    headers = ['Reference', 'Account', 'Corridor', 'Amount', 'Status'];
    rows = routerTransactions.map((row: any) => [row.referenceNumber || '—', row.userId?.email || '—', `${row.sourceCurrency}-${row.targetCurrency}`, `${row.sourceAmount} ${row.sourceCurrency}`, row.status]);
  } else if (section === 'subscriptions') {
    headers = ['Payment / Subscription', 'Plan', 'Status', 'Account'];
    rows = [
      ...subscriptionTransactions.subscriptions.map((row: any) => [row.providerSubscriptionId || row._id, row.planId, row.status, row.userId?.email || '—']),
      ...subscriptionTransactions.payments.map((row: any) => [row.providerPaymentId || row.providerTransactionId || row._id, 'Payment', row.status, row.userId?.email || '—']),
    ];
  } else if (section === 'enterprises') {
    headers = ['Account', 'Company', 'Plan', 'Status'];
    rows = enterprises.map((row: any) => [row.name, row.companyName || '—', row.selectedPlan, row.isActive ? 'Active' : 'Paused']);
  } else if (section === 'fxAnalytics' || section === 'rails') {
    headers = ['Corridor', 'Mid-rate', 'Rails', 'Active'];
    rows = corridors.map((row: any) => [row.corridor, String(row.midMarketRate), String(row.rails?.length || 0), String(row.rails?.filter((rail: any) => rail.isActive).length || 0)]);
  } else if (section === 'issues') {
    headers = ['Type', 'Reference', 'Status', 'Detail'];
    rows = [
      ...(issues.failedTransfers || []).map((row: any) => ['Transfer', row.referenceNumber, row.status, row.userId?.email || '—']),
      ...(issues.failedPayments || []).map((row: any) => ['Payment', row.providerPaymentId || row._id, row.status, row.userId?.email || '—']),
      ...(issues.supportTickets || []).map((row: any) => ['Ticket', row.reference, row.status, row.subject]),
    ];
  } else if (section === 'system') {
    headers = ['Action', 'Target', 'Actor', 'Time'];
    rows = audits.map((row: any) => [row.action, `${row.targetType}:${row.targetId}`, row.actorId?.email || '—', row.createdAt ? new Date(row.createdAt).toLocaleString() : '—']);
  }
  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-white">{titles[section] || section}</h1>
      {searchEnabled && (
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search email or reference / payment / ticket ID" className="mt-5 w-full max-w-xl rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-emerald-500" />
      )}
      {headers.length ? <AdminTable headers={headers} rows={rows} /> : (
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-5 text-sm text-slate-400">Operational records for this section are available through the existing admin APIs.</div>
      )}
    </div>
  );
}

function AdminTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="mt-5 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
      <table className="w-full min-w-[700px] text-left text-sm">
        <thead className="bg-slate-800/60 text-slate-400"><tr>{headers.map((header) => <th key={header} className="px-4 py-3 font-medium">{header}</th>)}</tr></thead>
        <tbody>{rows.length ? rows.map((row, index) => (
          <tr key={index} className="border-t border-slate-800 text-slate-200 hover:bg-slate-800/40">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-4 py-3">{cell || '—'}</td>)}</tr>
        )) : <tr><td colSpan={headers.length} className="px-4 py-8 text-center text-slate-400">No records found.</td></tr>}</tbody>
      </table>
    </div>
  );
}
