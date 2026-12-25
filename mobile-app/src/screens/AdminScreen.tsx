// Admin Control Center: mirrors the web admin workspace sections.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, TextInput, AppState } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import {
  API_BASE_URL, fetchAdminOverview, fetchAdminUsers, updateAdminUserPlan, fetchPaymentAdminOverview,
  retryPaymentActivation, fetchAdminRouterTransactions, fetchAdminCorridors,
  fetchAdminIssues, fetchAdminAudit, updateAdminRailConfig, createAdminCorridor,
} from '../lib/api';
import { storage } from '../lib/storage';
import { AdminTickets } from '../components/Support';
import { StatCard } from '../components/StatCard';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../constants/theme';

const SECTIONS = [
  ['overview', 'Business Overview'], ['transferOverview', 'Transfer Overview'], ['router', 'Transaction Operations'], ['paymentRail', 'Live Rail Spread & SLA Tuner'],
  ['enterprises', 'Enterprise Management'], ['financial', 'Financial Performance'], ['fxAnalytics', 'FX & Corridor Analytics'],
  ['issues', 'Exceptions & Risk Monitoring'], ['system', 'System & Administration'],
  ['supplierPartner', 'Supplier & Partner Management'],
] as const;
type Section = (typeof SECTIONS)[number][0];

const money = (v: unknown) => `$${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const text = (e: unknown) => (e instanceof Error ? e.message : 'Request failed.');

async function fetchSubscriptionOverview(filters: Record<string, string>) {
  const token = await storage.getToken();
  const res = await fetch(`${API_BASE_URL}/admin/subscription-overview?${new URLSearchParams(filters).toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unable to load subscription data.');
  return json.data;
}

async function fetchTransferAnalytics(filters: Record<string, string>) {
  const token = await storage.getToken();
  const res = await fetch(`${API_BASE_URL}/admin/transfer-analytics?${new URLSearchParams(filters).toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unable to load transfer analytics.');
  return json.data;
}

// Loads now and every `ms` while the app is in the foreground. Stale responses are ignored.
function useLive(load: () => Promise<any>, key: string, ms = 15000) {
  const [state, setState] = useState<{ key: string; data?: any; error?: string }>({ key });
  const latest = useRef(load);
  latest.current = load;
  const current = useRef(key);
  current.current = key;
  const refresh = useCallback(async () => {
    const asked = current.current;
    try {
      const data = await latest.current();
      if (asked === current.current) setState({ key: asked, data });
    } catch (e) {
      if (asked === current.current) setState((s) => ({ key: asked, data: s.key === asked ? s.data : undefined, error: text(e) }));
    }
  }, []);
  useEffect(() => {
    const first = setTimeout(refresh, 250);
    const timer = setInterval(() => { if (AppState.currentState === 'active') void refresh(); }, ms);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refresh(); });
    return () => { clearTimeout(first); clearInterval(timer); sub.remove(); };
  }, [key, ms, refresh]);
  return { data: state.key === key ? state.data : undefined, error: state.key === key ? state.error : undefined, refresh };
}

function Chips({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: ReadonlyArray<readonly [string, string]> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map(([id, label]) => (
        <Pressable key={id} onPress={() => onChange(id)} style={[styles.chip, value === id && styles.chipOn]}>
          <Text style={[styles.muted, value === id && { color: Colors.emeraldLight }]}>{label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Stats({ items }: { items: Array<[string, string | number]> }) {
  const colors = [Colors.purple, Colors.emerald, Colors.cyan, Colors.amber];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
      {items.map(([label, value], i) => (
        <View key={label} style={{ flexBasis: '47%', flexGrow: 1 }}>
          <StatCard label={label} value={`${value ?? 0}`} accentColor={colors[i % 4]} />
        </View>
      ))}
    </View>
  );
}

function Bars({ title, rows }: { title: string; rows: Array<[string, number]> }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  return (
    <Card title={title} lines={rows.length ? [] : ['No data for these filters.']}>
      {rows.map(([label, value]) => (
        <View key={label}>
          <Text style={styles.muted}>{label}: {value.toLocaleString()}</Text>
          <View style={{ height: 6, width: `${(value / max) * 100}%`, backgroundColor: Colors.emerald, borderRadius: 3 }} />
        </View>
      ))}
    </Card>
  );
}

function Card({ title, lines, children }: { title: string; lines: string[]; children?: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {lines.map((line, i) => <Text key={i} style={styles.muted}>{line}</Text>)}
      {children}
    </View>
  );
}

function Button({ label, onPress, color = '#7c3aed', disabled }: { label: string; onPress: () => void; color?: string; disabled?: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.button, { borderColor: color, backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Text style={{ color: '#ffffff', fontSize: FontSize.xs, fontWeight: FontWeight.bold }}>{label}</Text>
    </Pressable>
  );
}

// Same toggle pill as the web kill switch: shows the status and is tappable.
function Switch({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const color = on ? Colors.emerald : Colors.rose;
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={onPress}
      style={({ pressed }) => [styles.button, { flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: on ? Colors.emeraldBorder : Colors.roseBorder, backgroundColor: on ? Colors.emeraldBg : Colors.roseBg, opacity: pressed ? 0.7 : 1 }]}>
      <Ionicons name={on ? 'toggle' : 'toggle-outline'} size={18} color={color} />
      <Text style={{ color, fontSize: FontSize.xs, fontWeight: FontWeight.bold }}>{label}</Text>
    </Pressable>
  );
}

function Input(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={Colors.textDim} autoCapitalize="none" {...props} style={[styles.input, props.style]} />;
}

function confirm(message: string, action: () => Promise<unknown>, done: () => Promise<void>) {
  Alert.alert('Admin Control', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', onPress: async () => {
      try { await action(); await done(); } catch (e) { Alert.alert('Admin Action Failed', text(e)); }
    } },
  ]);
}

function Rail({ corridor, rail, done }: { corridor: string; rail: any; done: () => Promise<void> }) {
  const [draft, setDraft] = useState<Record<string, any>>({});
  const next = { ...rail, ...draft };
  const save = () => confirm(`Apply changes to ${rail.name} on ${corridor}?`, () => updateAdminRailConfig({
    corridor, railId: rail.railId, spreadBps: Number(next.spreadBps), fixedFee: Number(next.fixedFee),
    percentageFee: Number(next.percentageFee), estimatedHours: Number(next.estimatedHours), isActive: Boolean(next.isActive),
  }), async () => { await done(); setDraft({}); });
  return (
    <Card title={rail.name} lines={[rail.railType]}>
      <View style={styles.row}>
        {([['spreadBps', 'Spread bps'], ['fixedFee', 'Fee $'], ['estimatedHours', 'SLA h']] as const).map(([key, label]) => (
          <View key={key} style={{ flex: 1 }}>
            <Text style={styles.muted}>{label}</Text>
            <Input keyboardType="decimal-pad" value={String(next[key])} onChangeText={(v) => setDraft((d) => ({ ...d, [key]: v }))} />
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <Switch on={Boolean(next.isActive)} label={next.isActive ? 'Active Rail' : 'Disabled'} onPress={() => setDraft((d) => ({ ...d, isActive: !next.isActive }))} />
        <Button label="Save" disabled={!Object.keys(draft).length} onPress={save} />
      </View>
    </Card>
  );
}

function AccessDeniedScreen() {
  return (
    <View style={styles.deniedContainer}>
      <Ionicons name="shield-outline" size={40} color={Colors.rose} />
      <Text style={styles.heading}>403 Forbidden · Access Denied</Text>
      <Text style={styles.muted}>
        The Admin Control Center is restricted to authorized platform operators with role{' '}
        <Text style={{ color: Colors.rose }}>admin</Text>. Please sign in with administrator credentials.
      </Text>
    </View>
  );
}

export default function AdminScreen() {
  const { user } = useAuth();
  const [section, setSection] = useState<Section>('overview');
  if (user?.role !== 'admin') return <AccessDeniedScreen />;
  return (
    <View style={styles.screen}>
      <View style={{ padding: Spacing.sm }}><Chips value={section} onChange={(v) => setSection(v as Section)} options={SECTIONS} /></View>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <SectionView key={section} section={section} />
      </ScrollView>
    </View>
  );
}

function SectionView({ section }: { section: Section }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ dateRange: 'all', corridor: 'all', status: 'all', enterprise: 'all' });
  const [tf, setTf] = useState({ dateRange: 'all', corridor: 'all', status: 'all', enterprise: 'all' });
  const [picked, setPicked] = useState('USD-EUR');
  const [form, setForm] = useState({ source: 'USD', target: '', rate: '' });

  const { data, error, refresh } = useLive(async () => {
    switch (section) {
      case 'overview': return fetchSubscriptionOverview(filters);
      case 'transferOverview': return fetchTransferAnalytics(tf);
      case 'router': return fetchAdminRouterTransactions(25, search);
      case 'paymentRail':
      case 'fxAnalytics': return fetchAdminCorridors();
      case 'enterprises': return fetchAdminUsers();
      case 'financial': {
        const [platform, subs, ops] = await Promise.all([fetchAdminOverview(), fetchSubscriptionOverview({}), fetchPaymentAdminOverview()]);
        return { platform, subs, ops };
      }
      case 'issues': return fetchAdminIssues(search);
      case 'system': return fetchAdminAudit();
      default: return null;
    }
  }, `${section}|${search}|${JSON.stringify(filters)}|${JSON.stringify(tf)}`, section === 'financial' ? 20000 : 15000);

  const filter = (key: keyof typeof filters, options: ReadonlyArray<readonly [string, string]>) => (
    <Chips value={filters[key]} onChange={(v) => setFilters((f) => ({ ...f, [key]: v }))} options={options} />
  );

  let body: React.ReactNode = <Text style={styles.muted}>Loading…</Text>;
  if (section === 'supplierPartner') {
    body = <Text style={styles.muted}>Supplier and partner records are not built yet.</Text>;
  } else if (data) {
    if (section === 'transferOverview') {
      const k = data.kpis;
      body = (
        <>
          {([['dateRange', [['all', 'All time'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['1y', '1 year']]],
            ['corridor', [['all', 'All corridors'], ...data.options.corridors.map((c: string) => [c, c])]],
            ['status', [['all', 'All statuses'], ['SETTLED', 'Settled'], ['IN_CLEARING', 'In clearing'], ['FAILED', 'Failed']]],
            ['enterprise', [['all', 'All enterprises'], ...data.options.enterprises.map((e: any) => [e.id, e.name])]]] as Array<[keyof typeof tf, Array<[string, string]>]>).map(([name, options]) => (
            <Chips key={name} value={tf[name]} onChange={(v) => setTf((f) => ({ ...f, [name]: v }))} options={options} />
          ))}
          <Stats items={[['Total Enterprises', k.totalEnterprises], ['Active Enterprises', k.activeEnterprises], ['Total Transactions', k.totalTransactions], ['Executed Transactions', k.successfulTransactions],
            ['Volume (USD)', money(k.volumeUSD)], ['Revenue (USD)', money(k.revenueUSD)], ['Savings (USD)', money(k.savingsUSD)], ['Active Corridors', k.activeCorridors]]} />
          <Bars title="Transaction Status" rows={data.statusBreakdown.map((r: any) => [r.name, r.value])} />
          <Bars title="Volume Trend (USD)" rows={data.monthly.map((m: any) => [m.month, m.volume])} />
          <Bars title="Top Corridors (USD)" rows={data.topCorridors.map((c: any) => [c.name, c.volume])} />
          <Bars title="Monthly Revenue (USD)" rows={data.monthly.map((m: any) => [m.month, m.revenue])} />
          <Bars title="Customer Savings (USD)" rows={data.monthly.map((m: any) => [m.month, m.savings])} />
          <Bars title="Operational Health & Alerts" rows={[['In clearing', data.health.inClearing], ['Failed', data.health.failed], ['Past delivery estimate', data.health.slaOverdue], ['Disabled rails', data.health.disabledRails]]} />
          {data.unconvertedCurrencies.length > 0 && <Text style={styles.muted}>No rate for {data.unconvertedCurrencies.join(', ')}; excluded from USD totals.</Text>}
        </>
      );
    } else if (section === 'overview') {
      body = (
        <>
          <Stats items={[
            ['Registered Enterprises', data.totalRegisteredEnterprises], ['Active Enterprises', data.activeEnterprises],
            ['Total Subscribers', data.totalSubscribers], ['Active Paid Subscriptions', data.activePaidSubscriptions],
            ['Subscription Revenue', money(data.grossRevenue)], ['MRR', money(data.mrr)],
            ['Successful Payments', data.successfulPayments], ['Failed Payments', data.failedPayments],
          ]} />
          <Card title="Payment status" lines={(data.paymentStatus || []).map((p: any) => `${p.name}: ${p.value}`)} />
          <Card title="Plan distribution" lines={(data.planDistribution || []).map((p: any) => `${p.plan}: ${p.value}`)} />
          <Card title="Renewals and cancellations" lines={[`Renewals: ${data.renewals || 0}`, `Cancellations: ${data.cancellations || 0}`]} />
        </>
      );
    } else if (section === 'router') {
      body = data.map((r: any) => <Card key={r._id} title={`${r.referenceNumber} · ${r.status}`} lines={[`${r.sourceCurrency}-${r.targetCurrency} · ${r.sourceAmount} ${r.sourceCurrency}`, r.userId?.email || 'Unknown account']} />);
    } else if (section === 'paymentRail') {
      const feed = data.find((c: any) => c.corridor === picked) || data[0];
      body = feed && (
        <>
          <Chips value={feed.corridor} onChange={setPicked} options={data.map((c: any) => [c.corridor, c.corridor] as const)} />
          <Stats items={[['Active Rails', `${feed.rails.filter((r: any) => r.isActive).length} / ${feed.rails.length}`], ['Mid-rate', feed.midMarketRate]]} />
          {feed.rails.map((rail: any) => <Rail key={`${feed.corridor}:${rail.railId}`} corridor={feed.corridor} rail={rail} done={refresh} />)}
        </>
      );
    } else if (section === 'fxAnalytics') {
      const valid = /^[A-Z]{3}$/.test(form.source) && /^[A-Z]{3}$/.test(form.target) && form.source !== form.target && Number(form.rate) > 0;
      body = (
        <>
          <Card title="Provision New Currency Corridor" lines={[]}>
            <View style={styles.row}>
              {([['source', 'Source'], ['target', 'Target'], ['rate', 'Mid-rate']] as const).map(([key, label]) => (
                <Input key={key} style={{ flex: 1 }} placeholder={label} keyboardType={key === 'rate' ? 'decimal-pad' : 'default'} value={form[key]} onChangeText={(v) => setForm((f) => ({ ...f, [key]: v.toUpperCase() }))} />
              ))}
            </View>
            <Button label="Provision Corridor Rails" disabled={!valid} onPress={() => confirm(`Create ${form.source}-${form.target}?`,
              () => createAdminCorridor({ sourceCurrency: form.source, targetCurrency: form.target, midMarketRate: Number(form.rate) }),
              async () => { setForm({ source: 'USD', target: '', rate: '' }); await refresh(); })} />
          </Card>
          {data.map((c: any) => <Card key={c.corridor} title={c.corridor} lines={[`Mid ${c.midMarketRate} · ${c.rails.filter((r: any) => r.isActive).length}/${c.rails.length} rails active`]} />)}
        </>
      );
    } else if (section === 'enterprises') {
      const shown = data.filter((u: any) => `${u.companyName} ${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()));
      body = (
        <>
          <Stats items={[['Accounts', data.length], ['Active', data.filter((u: any) => u.isActive).length]]} />
          {shown.map((u: any) => {
            const retainer = u.pricingPlan === 'fixed_retainer';
            return (
              <Card key={u._id} title={u.companyName || u.name} lines={[u.email, `${u.role.replace('_', ' ')} · ${retainer ? '$2,000/mo retainer' : `${u.basisPointSplitRate || 20}% profit split`}`]}>
                <View style={styles.row}>
                  <Button label={retainer ? 'Switch to split' : 'Switch to retainer'} onPress={() => confirm(`Change the billing model for ${u.email}?`,
                    () => updateAdminUserPlan(u._id, { pricingPlan: retainer ? 'basis_point_split' : 'fixed_retainer' }), refresh)} />
                  <Switch on={Boolean(u.isActive)} label={u.isActive ? 'Active' : 'Paused'} onPress={() => confirm(`${u.isActive ? 'Pause' : 'Activate'} ${u.email}?`,
                    () => updateAdminUserPlan(u._id, { isActive: !u.isActive }), refresh)} />
                </View>
              </Card>
            );
          })}
        </>
      );
    } else if (section === 'financial') {
      const { platform, subs, ops } = data;
      body = (
        <>
          <Text style={styles.title}>Platform and rail transfers</Text>
          <Stats items={[['Rail Revenue (Profit Split)', money(platform.totalPlatformRevenueUSD)], ['Executed Volume', money(platform.totalVolumeUSD)],
            ['Corporate Accounts', platform.totalUsers], ['Active Corridors', platform.activeCorridorsCount],
            ['Executed Transfers', platform.totalTransfers], ['In Clearing', platform.pendingTransfers ?? 0]]} />
          <Text style={styles.title}>Subscription and plan payments</Text>
          <Stats items={[['Subscription Revenue', money(subs.grossRevenue)], ['MRR', money(subs.mrr)],
            ['Successful Payments', subs.successfulPayments], ['Failed Payments', subs.failedPayments]]} />
          <Card title="Payment operations" lines={[`Subscriptions: ${ops.subscriptions?.length || 0} · Payments: ${ops.payments?.length || 0}`,
            `Webhook failures: ${ops.webhookFailures?.length || 0} · Support tickets: ${ops.supportTickets?.length || 0}`]} />
          {(ops.subscriptions || []).filter((s: any) => ['failed', 'activation_pending'].includes(s.status)).map((s: any) => (
            <Card key={s._id} title={`${s.planId} · ${s.status}`} lines={[]}>
              <Button label="Retry activation" color={Colors.emerald} onPress={() => confirm('Retry this activation?', () => retryPaymentActivation(s._id), refresh)} />
            </Card>
          ))}
        </>
      );
    } else if (section === 'issues') {
      const rows = [
        ...(data.failedTransfers || []).map((r: any) => [r._id, `Rail transfer ${r.referenceNumber}`, r.status]),
        ...(data.failedPayments || []).map((r: any) => [r._id, `Subscription payment ${r.providerPaymentId || r._id}`, r.status]),
        ...(data.failedWebhooks || []).map((r: any) => [r._id, `Webhook ${r.eventType}`, r.status]),
      ];
      body = (
        <>
          {rows.length ? rows.map(([id, title, status]) => <Card key={id} title={title} lines={[status]} />) : <Text style={styles.muted}>No system errors.</Text>}
          <AdminTickets />
        </>
      );
    } else if (section === 'system') {
      body = data.map((r: any) => <Card key={r._id} title={r.action} lines={[`${r.targetType}:${r.targetId}`, `${r.actorId?.email || 'Unknown'} · ${new Date(r.createdAt).toLocaleString()}`]} />);

    }
  }

  return (
    <>
      <Text style={styles.heading}>{SECTIONS.find(([id]) => id === section)?.[1]}{section === 'paymentRail' ? ' (Real-Time Margin Engine)' : ''}</Text>
      {section === 'overview' && (
        <>
          {filter('dateRange', [['all', 'All time'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['1y', '1 year']])}
          {filter('corridor', [['all', 'All corridors'], ['USD-INR', 'USD-INR'], ['EUR-INR', 'EUR-INR'], ['GBP-INR', 'GBP-INR'], ['USD-EUR', 'USD-EUR']])}
          {filter('status', [['all', 'All statuses'], ['successful', 'Successful'], ['pending', 'Pending'], ['failed', 'Failed'], ['refunded', 'Refunded']])}
          {filter('enterprise', [['all', 'All plans'], ['growth', 'Growth'], ['business', 'Business'], ['enterprise', 'Enterprise']])}
        </>
      )}
      {['router', 'issues', 'enterprises'].includes(section) && <Input placeholder="Search email, company or reference" value={search} onChangeText={setSearch} />}
      {error && <View style={styles.alert}><Ionicons name="alert-circle-outline" size={18} color={Colors.rose} /><Text style={{ color: Colors.rose, flex: 1 }}>{error}</Text></View>}
      {error && !data ? null : body}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.sm },
  heading: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.text },
  title: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.text },
  muted: { fontSize: FontSize.sm, color: Colors.textMuted },
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: Radius.xl, padding: Spacing.md, gap: 6 },
  chip: { borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, borderRadius: Radius.md, paddingHorizontal: 10, paddingVertical: 8 },
  chipOn: { borderColor: Colors.emeraldBorder, backgroundColor: Colors.emeraldBg },
  row: { flexDirection: 'row', gap: Spacing.sm },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, color: Colors.text, paddingHorizontal: 12, paddingVertical: 8 },
  button: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'flex-start' },
  alert: { flexDirection: 'row', gap: 8, borderWidth: 1, borderColor: Colors.roseBorder, backgroundColor: Colors.roseBg, borderRadius: Radius.md, padding: Spacing.sm },
  deniedContainer: { flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.sm },
});
