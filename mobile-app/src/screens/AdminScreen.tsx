// ─────────────────────────────────────────────────────────────────
// Screen 6: Admin Control Center
// Migrated from: TAB 5 in page.tsx
// Security: role check enforced BEFORE any data fetch
// Non-admin users see a 403 barrier — same as web version
// ─────────────────────────────────────────────────────────────────
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminOverview,
  fetchAdminUsers,
  updateAdminUserPlan,
  fetchPaymentAdminOverview,
  retryPaymentActivation,
  fetchAdminDashboard,
  fetchAdminRouterTransactions,
  fetchAdminSubscriptionTransactions,
  fetchAdminClients,
  fetchAdminEnterprises,
  fetchAdminCorridors,
  fetchAdminIssues,
  fetchAdminAudit,
} from '../lib/api';
import type { AdminOverview, AdminUser } from '../types/fx';
import { StatCard } from '../components/StatCard';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../constants/theme';

function AccessDeniedScreen() {
  return (
    <View style={styles.deniedContainer}>
      <View style={styles.deniedIcon}>
        <Ionicons name="shield-outline" size={40} color={Colors.rose} />
      </View>
      <Text style={styles.deniedTitle}>403 Forbidden · Access Denied</Text>
      <Text style={styles.deniedDesc}>
        The Admin Control Center is restricted to authorized platform operators with role{' '}
        <Text style={styles.deniedCode}>admin</Text>. Please sign in with administrator credentials.
      </Text>
    </View>
  );
}

function UserRow({ user, onToggle }: { user: AdminUser; onToggle: () => void }) {
  const roleColor = user.role === 'admin' ? Colors.purple : Colors.emerald;
  return (
    <View style={styles.userRow}>
      <View style={styles.userAvatar}>
        <Text style={[styles.userAvatarText, { color: roleColor }]}>
          {user.name.charAt(0)}
        </Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
        <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
        <Text style={[styles.userRole, { color: roleColor }]}>
          {user.role.replace('_', ' ')} · {user.pricingPlan.replace('_', ' ')}
        </Text>
      </View>
      <Pressable
        style={[styles.toggleBtn, { borderColor: user.isActive ? Colors.emeraldBorder : Colors.roseBorder, backgroundColor: user.isActive ? Colors.emeraldBg : Colors.roseBg }]}
        onPress={onToggle}
      >
        <Text style={{ fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: user.isActive ? Colors.emerald : Colors.rose }}>
          {user.isActive ? 'Active' : 'Paused'}
        </Text>
      </Pressable>
    </View>
  );
}

export default function AdminScreen() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [section, setSection] = useState<'overview' | 'router' | 'subscriptions' | 'paymentRail' | 'clients' | 'enterprises' | 'financial' | 'rails' | 'fxAnalytics' | 'supplierPartner' | 'savingsAudit' | 'issues' | 'audit'>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [routerTransactions, setRouterTransactions] = useState<any[]>([]);
  const [subscriptionTransactions, setSubscriptionTransactions] = useState<any>({ subscriptions: [], payments: [] });
  const [clientSearch, setClientSearch] = useState('');
  const [searchedClients, setSearchedClients] = useState<any[]>([]);
  const [enterprises, setEnterprises] = useState<any[]>([]);
  const [corridors, setCorridors] = useState<any[]>([]);
  const [issues, setIssues] = useState<any>({});
  const [audits, setAudits] = useState<any[]>([]);
  const [routerSearch, setRouterSearch] = useState('');
  const [subscriptionSearch, setSubscriptionSearch] = useState('');
  const [issueSearch, setIssueSearch] = useState('');

  // Role gate — load data only if admin
  useEffect(() => {
    if (user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    Promise.all([
      fetchAdminOverview(),
      fetchAdminUsers(),
      fetchPaymentAdminOverview(),
      fetchAdminDashboard(),
      fetchAdminRouterTransactions(),
      fetchAdminSubscriptionTransactions(),
      fetchAdminClients(),
      fetchAdminEnterprises(),
      fetchAdminCorridors(),
      fetchAdminIssues(),
      fetchAdminAudit(),
    ])
      .then(([ov, us, payments, dash, router, billing, clients, enterpriseRows, corridorRows, issueRows, auditRows]) => {
        setOverview(ov);
        setUsers(us);
        setPaymentData(payments);
        setDashboard(dash);
        setRouterTransactions(router);
        setSubscriptionTransactions(billing);
        setSearchedClients(clients);
        setEnterprises(enterpriseRows);
        setCorridors(corridorRows);
        setIssues(issueRows);
        setAudits(auditRows);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const timer = setTimeout(() => {
      void fetchAdminClients(clientSearch).then(setSearchedClients).catch((err: Error) => setError(err.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [clientSearch, user]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const timer = setTimeout(() => {
      void fetchAdminRouterTransactions(25, routerSearch).then(setRouterTransactions).catch((err: Error) => setError(err.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [routerSearch, user]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const timer = setTimeout(() => {
      void fetchAdminSubscriptionTransactions(25, subscriptionSearch).then(setSubscriptionTransactions).catch((err: Error) => setError(err.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [subscriptionSearch, user]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const timer = setTimeout(() => {
      void fetchAdminIssues(issueSearch).then(setIssues).catch((err: Error) => setError(err.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [issueSearch, user]);

  // Hard guard — no admin, no view
  if (user?.role !== 'admin') {
    return <AccessDeniedScreen />;
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.purple} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={40} color={Colors.rose} />
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const handleToggleUser = (u: AdminUser) => {
    Alert.alert(
      u.isActive ? 'Pause Account' : 'Activate Account',
      `${u.isActive ? 'Pause' : 'Activate'} account for ${u.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              const updated = await updateAdminUserPlan(u._id, { isActive: !u.isActive });
              setUsers((prev) => prev.map((x) => (x._id === u._id ? updated : x)));
            } catch (err: unknown) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Update failed');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Header Badge */}
      <View style={styles.adminBanner}>
        <View style={styles.adminBadge}>
          <Ionicons name="shield-checkmark" size={14} color={Colors.purple} />
          <Text style={styles.adminBadgeText}>SYSTEM ADMINISTRATOR PANEL</Text>
        </View>
        <Text style={styles.adminTitle}>Platform Control</Text>
        <Text style={styles.adminSub}>Signed in as {user?.name} · {user?.email}</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {([
          ['overview', 'Overview'],
          ['router', 'Router Transactions'],
          ['subscriptions', 'Subscription Transactions'],
          ['paymentRail', 'Payment Rail Performance'],
          ['clients', 'Client Accounts'],
          ['enterprises', 'Enterprise'],
          ['financial', 'Financials & KPIs'],
          ['rails', 'Rails & Corridors'],
          ['fxAnalytics', 'FX & Corridor Analytics'],
          ['supplierPartner', 'Supplier & Partner Management'],
          ['savingsAudit', 'Savings & Profit-Split Audit'],
          ['issues', 'Exceptions & Risk Monitoring'],
          ['audit', 'System & Administration'],
        ] as const).map(([id, label]) => (
          <Pressable
            key={id}
            onPress={() => setSection(id)}
            style={{
              borderWidth: 1,
              borderColor: section === id ? Colors.emeraldBorder : Colors.border,
              backgroundColor: section === id ? Colors.emeraldBg : Colors.surface,
              borderRadius: Radius.md,
              paddingHorizontal: 10,
              paddingVertical: 8,
            }}
          >
            <Text style={{ color: section === id ? Colors.emeraldLight : Colors.textMuted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {section === 'overview' && dashboard && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Business Overview</Text>
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <StatCard label="Users" value={`${dashboard.users}`} sub="All accounts" accentColor={Colors.purple} />
              <StatCard label="Active Subscriptions" value={`${dashboard.activeSubscriptions}`} sub="Active provider state" accentColor={Colors.emerald} />
            </View>
            <View style={styles.gridRow}>
              <StatCard label="Router Volume" value={`$${Number(dashboard.routingVolume || 0).toLocaleString()}`} sub={`${dashboard.routingTransactions} transactions`} accentColor={Colors.cyan} />
              <StatCard label="Customer Savings" value={`$${Number(dashboard.customerSavings || 0).toLocaleString()}`} sub="Recorded transfer savings" accentColor={Colors.amber} />
            </View>
          </View>
        </View>
      )}

      {section === 'router' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Router / Exchange Transactions</Text>
          <TextInput value={routerSearch} onChangeText={setRouterSearch} placeholder="Search email or router reference / invoice ID" placeholderTextColor={Colors.textDim} style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, color: Colors.text, paddingHorizontal: 12, paddingVertical: 10 }} />
          {routerTransactions.map((row) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.referenceNumber} · {row.status}</Text>
              <Text style={styles.healthLabel}>{row.sourceCurrency}-{row.targetCurrency} · {row.sourceAmount} {row.sourceCurrency}</Text>
              <Text style={styles.healthLabel}>{row.userId?.email || 'Unknown account'}</Text>
            </View>
          ))}
          {!routerTransactions.length && <Text style={styles.healthLabel}>No router transactions found.</Text>}
        </View>
      )}

      {section === 'subscriptions' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Subscription & Payment Transactions</Text>
          <TextInput value={subscriptionSearch} onChangeText={setSubscriptionSearch} placeholder="Search email, payment or subscription ID" placeholderTextColor={Colors.textDim} style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, color: Colors.text, paddingHorizontal: 12, paddingVertical: 10 }} />
          {subscriptionTransactions.subscriptions?.map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.providerSubscriptionId || row._id} · {row.planId}</Text>
              <Text style={styles.healthLabel}>Status: {row.status} · {row.userId?.email || 'Unknown account'}</Text>
            </View>
          ))}
          {subscriptionTransactions.payments?.map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.providerPaymentId || row._id} · {row.status}</Text>
              {!!row.providerTransactionId && <Text style={styles.healthLabel}>Provider transaction: {row.providerTransactionId}</Text>}
              <Text style={styles.healthLabel}>{row.amountMinor != null ? `${(row.amountMinor / 100).toFixed(2)} ${row.currency || ''}` : 'Amount unavailable'} · {row.userId?.email || 'Unknown account'}</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'clients' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Client Accounts</Text>
          <TextInput
            value={clientSearch}
            onChangeText={setClientSearch}
            placeholder="Search name, email or company"
            placeholderTextColor={Colors.textDim}
            style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, color: Colors.text, paddingHorizontal: 12, paddingVertical: 10 }}
          />
          {searchedClients.map((row) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.name} · {row.email}</Text>
              <Text style={styles.healthLabel}>{row.role} · {row.selectedPlan || row.pricingPlan} · {row.isActive ? 'Active' : 'Paused'}</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'enterprises' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Enterprise Management</Text>
          {enterprises.map((row) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.name} · {row.companyName || 'No company'}</Text>
              <Text style={styles.healthLabel}>{row.selectedPlan} · {row.isActive ? 'Active' : 'Paused'}</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'rails' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Rails & Corridors</Text>
          {corridors.map((row) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.corridor} · Mid {row.midMarketRate}</Text>
              <Text style={styles.healthLabel}>{row.rails?.filter((rail: any) => rail.isActive).length || 0}/{row.rails?.length || 0} rails active</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'issues' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Exceptions & Issues</Text>
          <TextInput value={issueSearch} onChangeText={setIssueSearch} placeholder="Search email, reference, ticket or payment ID" placeholderTextColor={Colors.textDim} style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, color: Colors.text, paddingHorizontal: 12, paddingVertical: 10 }} />
          {(issues.failedTransfers || []).map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}><Text style={styles.healthLabel}>Transfer {row.referenceNumber} · {row.status}</Text></View>
          ))}
          {(issues.failedPayments || []).map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}><Text style={styles.healthLabel}>Payment {row.providerPaymentId || row._id} · {row.status}</Text></View>
          ))}
          {(issues.failedWebhooks || []).map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}><Text style={styles.healthLabel}>Webhook {row.eventType} · {row.status}</Text></View>
          ))}
          {(issues.supportTickets || []).map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}><Text style={styles.healthLabel}>Ticket {row.reference} · {row.status}</Text></View>
          ))}
        </View>
      )}

      {section === 'audit' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Audit Log</Text>
          {audits.map((row) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.action} · {row.targetType}:{row.targetId}</Text>
              <Text style={styles.healthLabel}>{row.actorId?.email || 'Unknown'} · {row.createdAt ? new Date(row.createdAt).toLocaleString() : ''}</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'paymentRail' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Payment Rail Performance</Text>
          {subscriptionTransactions.payments?.map((row: any) => (
            <View key={row._id} style={styles.paymentAdminCard}>
              <Text style={styles.healthLabel}>{row.providerPaymentId || row.providerTransactionId || row._id} · {row.status}</Text>
              <Text style={styles.healthLabel}>{row.amountMinor != null ? `${(row.amountMinor / 100).toFixed(2)} ${row.currency || ''}` : 'Amount unavailable'}</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'financial' && dashboard && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Financials & KPIs</Text>
          <StatCard label="Subscription Revenue" value={`$${Number(dashboard.subscriptionRevenue || 0).toLocaleString()}`} sub="Reconciled payment records" accentColor={Colors.emerald} />
          <StatCard label="Router Profit Split" value={`$${Number(dashboard.routingRevenue || 0).toLocaleString()}`} sub="Recorded routing profit" accentColor={Colors.purple} />
        </View>
      )}

      {section === 'fxAnalytics' && dashboard && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>FX & Corridor Analytics</Text>
          {(dashboard.monthlyRoutingVolume || []).map((point: any) => (
            <View key={point.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: Colors.textMuted, width: 36, fontSize: 12 }}>{point.label}</Text>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: Colors.emerald, width: `${Math.min(100, Number(point.value || 0) / Math.max(...(dashboard.monthlyRoutingVolume || []).map((p: any) => Number(p.value || 0)), 1) * 100)}%` }} />
            </View>
          ))}
        </View>
      )}

      {section === 'supplierPartner' && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Supplier & Partner Management</Text>
          <Text style={styles.healthLabel}>Partner and supplier operations are available through the configured corridor and rail records.</Text>
        </View>
      )}

      {section === 'savingsAudit' && dashboard && (
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={styles.sectionTitle}>Savings & Profit-Split Audit</Text>
          <StatCard label="Customer Savings" value={`$${Number(dashboard.customerSavings || 0).toLocaleString()}`} sub="Recorded transfer savings" accentColor={Colors.cyan} />
          <StatCard label="Router Profit Split" value={`$${Number(dashboard.routingRevenue || 0).toLocaleString()}`} sub="Recorded routing profit" accentColor={Colors.amber} />
        </View>
      )}

      {paymentData && (
        <View style={styles.paymentAdminCard}>
          <Text style={styles.sectionTitle}>Payment Operations</Text>
          <Text style={styles.healthLabel}>Subscriptions: {paymentData.subscriptions?.length || 0} · Payments: {paymentData.payments?.length || 0}</Text>
          <Text style={styles.healthLabel}>Webhook failures: {paymentData.webhookFailures?.length || 0} · Support tickets: {paymentData.supportTickets?.length || 0}</Text>
          {paymentData.activationFailures?.map((subscription: any) => (
            <View key={subscription._id} style={styles.healthRow}>
              <Text style={styles.healthLabel}>{subscription.planId} · {subscription.status}</Text>
              <Pressable
                onPress={async () => {
                  try {
                    await retryPaymentActivation(subscription._id);
                    setPaymentData(await fetchPaymentAdminOverview());
                  } catch (retryError) {
                    Alert.alert('Error', retryError instanceof Error ? retryError.message : 'Retry failed');
                  }
                }}
                style={styles.toggleBtn}
              >
                <Text style={{ color: Colors.emerald, fontSize: FontSize.xs }}>Retry activation</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* Platform Overview */}
      {overview && (
        <>
          <Text style={styles.sectionTitle}>Platform Overview</Text>
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <StatCard
                label="Total Revenue"
                value={`$${overview.totalPlatformRevenueUSD.toLocaleString()}`}
                sub={`$${overview.monthlyRetainerRunRate.toLocaleString()} retainers`}
                accentColor={Colors.purple}
              />
              <StatCard
                label="Total Volume"
                value={`$${(overview.totalVolumeUSD / 1_000_000).toFixed(2)}M`}
                sub={`${overview.totalTransfers} transfers`}
                accentColor={Colors.emerald}
              />
            </View>
            <View style={styles.gridRow}>
              <StatCard
                label="Enterprise Accounts"
                value={`${overview.totalUsers}`}
                sub={`${overview.retainerClientsCount} retainer · ${overview.bpsClientsCount} BPS`}
                accentColor={Colors.cyan}
              />
              <StatCard
                label="Active Corridors"
                value={`${overview.activeCorridorsCount}`}
                sub={`System: ${overview.systemHealth.status}`}
                accentColor={Colors.amber}
              />
            </View>
          </View>

          {/* System Health */}
          <View style={styles.healthCard}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="server-outline" size={14} color={Colors.emerald} />
              <Text style={styles.cardTitle}>System Health</Text>
              <View style={styles.healthDot} />
              <Text style={styles.healthStatus}>{overview.systemHealth.status}</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>RAM Usage</Text>
              <Text style={styles.healthValue}>{overview.systemHealth.memoryRssMb} MB</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>Uptime</Text>
              <Text style={styles.healthValue}>
                {Math.floor(overview.systemHealth.uptimeSeconds / 3600)}h {Math.floor((overview.systemHealth.uptimeSeconds % 3600) / 60)}m
              </Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>Node.js</Text>
              <Text style={styles.healthValue}>{overview.systemHealth.nodeVersion}</Text>
            </View>
          </View>
        </>
      )}

      {/* User Management */}
      {users.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>User Management</Text>
          <View style={styles.usersCard}>
            {users.map((u) => (
              <UserRow key={u._id} user={u} onToggle={() => handleToggleUser(u)} />
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg, gap: Spacing.sm },
  errorText: { fontSize: FontSize.base, color: Colors.rose, textAlign: 'center' },

  // 403 barrier
  deniedContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  deniedIcon: {
    width: 72,
    height: 72,
    borderRadius: Radius.xl,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  deniedTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginBottom: Spacing.sm },
  deniedDesc: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
  deniedCode: { fontFamily: 'monospace', color: Colors.rose },

  // Admin banner
  adminBanner: {
    backgroundColor: Colors.purpleBg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: 4 },
  adminBadgeText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.purple },
  adminTitle: { fontSize: FontSize['2xl'], fontWeight: FontWeight.bold, color: Colors.text },
  adminSub: { fontSize: FontSize.xs, color: Colors.textDim, marginTop: 2 },

  sectionTitle: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.textMuted, marginBottom: Spacing.sm },
  grid: { gap: Spacing.sm, marginBottom: Spacing.md },
  gridRow: { flexDirection: 'row', gap: Spacing.sm },

  healthCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  paymentAdminCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.sm },
  cardTitle: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.text, flex: 1 },
  healthDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.emerald },
  healthStatus: { fontSize: FontSize.xs, color: Colors.emerald, fontWeight: FontWeight.semibold },
  healthRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  healthLabel: { fontSize: FontSize.sm, color: Colors.textMuted },
  healthValue: { fontSize: FontSize.sm, color: Colors.text, fontWeight: FontWeight.medium },

  usersCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMid,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  userAvatarText: { fontSize: FontSize.base, fontWeight: FontWeight.bold },
  userInfo: { flex: 1 },
  userName: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.text },
  userEmail: { fontSize: FontSize.xs, color: Colors.textDim },
  userRole: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, marginTop: 2 },
  toggleBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
});
