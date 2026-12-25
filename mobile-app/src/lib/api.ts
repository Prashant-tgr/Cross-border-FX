// ─────────────────────────────────────────────────────────────────
// API Layer — React Native / Expo adaptation
// Changes from web version:
//   - localStorage  →  expo-secure-store (via storage.ts)
//   - typeof window guards removed (always native context)
//   - NEXT_PUBLIC_ env var  →  process.env.EXPO_PUBLIC_API_URL
// All fetch logic and mock data is preserved exactly.
// ─────────────────────────────────────────────────────────────────

import { storage } from './storage';
import type {
  RateFeedCorridor,
  RoutingQuoteResponse,
  EvaluatedRoute,
  Supplier,
  AnalyticsSummary,
  AdminOverview,
  AdminUser,
  UpdateRailPayload,
  AuthResponse,
} from '../types/fx';

// ── Config ────────────────────────────────────────────────────────
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'https://api.crossborderfx.cv/api';

// ── Helpers ───────────────────────────────────────────────────────
async function authHeader(): Promise<Record<string, string>> {
  const token = await storage.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function authJson(): Promise<Record<string, string>> {
  const token = await storage.getToken();
  const base: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) base.Authorization = `Bearer ${token}`;
  return base;
}

// ── Mock Data ─────────────────────────────────────────────────────
export const MOCK_CORRIDORS: RateFeedCorridor[] = [
  {
    corridor: 'USD-EUR',
    sourceCurrency: 'USD',
    targetCurrency: 'EUR',
    midMarketRate: 0.9242,
    lastUpdated: new Date().toISOString(),
    rails: [
      {
        railId: 'swift',
        name: 'SWIFT Correspondent Network',
        railType: 'SWIFT',
        exchangeRate: 0.902,
        spreadBps: 240,
        fixedFee: 45.0,
        percentageFee: 0.0015,
        estimatedHours: 48,
        reliabilityScore: 99.5,
        supportedCorridors: ['USD-EUR'],
        isActive: true,
      },
      {
        railId: 'local_clearing',
        name: 'Local Domestic Rail (SEPA Instant)',
        railType: 'LOCAL_RAILS',
        exchangeRate: 0.9201,
        spreadBps: 45,
        fixedFee: 4.5,
        percentageFee: 0.0008,
        estimatedHours: 1.5,
        reliabilityScore: 99.1,
        supportedCorridors: ['USD-EUR'],
        isActive: true,
      },
      {
        railId: 'airwallex',
        name: 'Airwallex Treasury Rail',
        railType: 'FINTECH_PARTNER',
        exchangeRate: 0.9216,
        spreadBps: 28,
        fixedFee: 3.0,
        percentageFee: 0.0012,
        estimatedHours: 4,
        reliabilityScore: 99.4,
        supportedCorridors: ['USD-EUR'],
        isActive: true,
      },
    ],
  },
  {
    corridor: 'USD-INR',
    sourceCurrency: 'USD',
    targetCurrency: 'INR',
    midMarketRate: 86.48,
    lastUpdated: new Date().toISOString(),
    rails: [
      {
        railId: 'swift',
        name: 'SWIFT Correspondent Network',
        railType: 'SWIFT',
        exchangeRate: 84.4,
        spreadBps: 240,
        fixedFee: 45.0,
        percentageFee: 0.0015,
        estimatedHours: 48,
        reliabilityScore: 99.5,
        supportedCorridors: ['USD-INR'],
        isActive: true,
      },
      {
        railId: 'local_clearing',
        name: 'Local Domestic Rail (NEFT/IMPS)',
        railType: 'LOCAL_RAILS',
        exchangeRate: 86.1,
        spreadBps: 44,
        fixedFee: 3.0,
        percentageFee: 0.0008,
        estimatedHours: 2,
        reliabilityScore: 98.8,
        supportedCorridors: ['USD-INR'],
        isActive: true,
      },
      {
        railId: 'wise',
        name: 'Wise Business Engine',
        railType: 'FINTECH_PARTNER',
        exchangeRate: 86.0,
        spreadBps: 32,
        fixedFee: 2.5,
        percentageFee: 0.0019,
        estimatedHours: 2,
        reliabilityScore: 99.8,
        supportedCorridors: ['USD-INR'],
        isActive: true,
      },
    ],
  },
];

export const MOCK_SUPPLIERS: Supplier[] = [
  {
    _id: 'sup_1',
    supplierName: 'Apex Industrial Dynamics Ltd.',
    contactEmail: 'finance@apexind.com',
    country: 'Germany',
    settlementCurrency: 'EUR',
    bankName: 'Deutsche Bank AG',
    accountNumberOrIban: 'DE89370400440532013000',
    swiftBicOrRouting: 'DEUTDEDB',
    category: 'Manufacturing Components',
    preferredRoutingStrategy: 'LOWEST_COST',
    totalDisbursedAmount: 1_250_000,
  },
  {
    _id: 'sup_2',
    supplierName: 'Bangalore Microcircuits Corp.',
    contactEmail: 'treasury@bangaloretech.in',
    country: 'India',
    settlementCurrency: 'INR',
    bankName: 'HDFC Bank Ltd.',
    accountNumberOrIban: '50100123456789',
    swiftBicOrRouting: 'HDFCINBB',
    category: 'Electronics & Semiconductors',
    preferredRoutingStrategy: 'FASTEST_DELIVERY',
    totalDisbursedAmount: 870_000,
  },
];

export const MOCK_ANALYTICS: AnalyticsSummary = {
  totalTransfers: 142,
  totalVolumeUSD: 4_850_000,
  totalDirectFeesPaid: 24_250,
  totalBenchmarkCost: 136_200,
  totalClientSavings: 114_200,
  averageSavingsPercentage: 83.8,
  monetization: {
    currentPlan: 'basis_point_split',
    retainerMonthly: 2000,
    totalProfitSplitEarned: 22_840,
  },
  railBreakdown: { SWIFT: 18, LOCAL_RAILS: 89, FINTECH_PARTNER: 35 },
};

// ── Auth ──────────────────────────────────────────────────────────
export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Login failed. Please check credentials.');

  if (json.token) await storage.setToken(json.token);

  return { token: json.token, user: json.data.user };
}

export async function requestPasswordResetApi(email: string): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unable to request a password reset.');
  return json.message;
}

export async function resetPasswordApi(
  email: string,
  otp: string,
  password: string
): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, password }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unable to reset your password.');
  return json.message;
}

export async function registerApi(payload: {
  name: string;
  email: string;
  password: string;
  companyName?: string;
}): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Registration failed.');

  return json.message;
}

export async function verifyEmailApi(
  email: string,
  otp: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unable to verify your email.');
  if (json.token) await storage.setToken(json.token);

  return { token: json.token, user: json.data.user };
}

export async function resendEmailVerificationApi(email: string): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Unable to resend the verification code.');
  return json.message;
}

export type SessionValidationResult =
  | { status: 'authenticated'; user: AuthResponse['user'] }
  | { status: 'unauthenticated' }
  | { status: 'temporary_error'; message: string };

export async function getMeApi(): Promise<SessionValidationResult> {
  let token: string | null;
  try {
    token = await storage.getToken();
  } catch {
    return { status: 'temporary_error', message: 'Unable to access secure session storage.' };
  }
  if (!token) return { status: 'unauthenticated' };

  try {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      try {
        const json = await res.json();
        if (json.data?.user) return { status: 'authenticated', user: json.data.user };
      } catch {
        return { status: 'temporary_error', message: 'Session verification returned an invalid response.' };
      }
      return { status: 'temporary_error', message: 'Session verification returned an invalid response.' };
    }
    if (res.status === 401) return { status: 'unauthenticated' };
    if (res.status === 429) {
      return { status: 'temporary_error', message: 'Too many authentication requests. Please wait before trying again.' };
    }
    if (res.status >= 500) {
      return { status: 'temporary_error', message: 'Unable to verify your session because the server is temporarily unavailable.' };
    }
    if (res.status === 403) {
      return { status: 'temporary_error', message: 'Session verification is temporarily unavailable.' };
    }
    return { status: 'temporary_error', message: 'Unable to verify your session. Please try again.' };
  } catch {
    return { status: 'temporary_error', message: 'Network unavailable. Your saved session will be kept.' };
  }
}

export async function logoutApi(): Promise<void> {
  await storage.deleteToken();
}

// ── Rates ─────────────────────────────────────────────────────────
export async function fetchCorridors(): Promise<RateFeedCorridor[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/rates/corridors`, {
      headers: await authHeader(),
    });
    if (res.ok) {
      const json = await res.json();
      return Array.isArray(json.data) ? json.data : [];
    }
  } catch {
    return [];
  }
  return [];
}

// ── Routing Quote ─────────────────────────────────────────────────
export async function fetchRoutingQuote(
  sourceCurrency: string,
  targetCurrency: string,
  amount: number,
  strategy: string = 'LOWEST_COST'
): Promise<RoutingQuoteResponse> {
  const headers = await authJson();
  const res = await fetch(`${API_BASE_URL}/routing/optimize`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sourceCurrency: sourceCurrency.toUpperCase(),
      targetCurrency: targetCurrency.toUpperCase(),
      amount,
      strategy,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'Routing quote is not available for this plan.');
  }
  if (!json.data) throw new Error('Routing quote response was incomplete.');
  return json.data;
}

const FALLBACK_MID_RATES: Record<string, number> = {
  'USD-EUR': 0.9242,
  'EUR-USD': 1.082,
  'USD-INR': 86.48,
  'INR-USD': 0.0116,
  'USD-GBP': 0.785,
  'GBP-USD': 1.274,
  'USD-JPY': 153.25,
  'JPY-USD': 0.00653,
  'USD-SGD': 1.3485,
  'USD-CAD': 1.382,
  'USD-AUD': 1.512,
  'EUR-GBP': 0.851,
  'EUR-INR': 93.6,
  'GBP-INR': 110.2,
};

function buildMockQuote(
  sourceCurrency: string,
  targetCurrency: string,
  amount: number
): RoutingQuoteResponse {
  const key = `${sourceCurrency}-${targetCurrency}`.toUpperCase();
  const corridor = MOCK_CORRIDORS.find((c) => c.corridor === key);
  const mid = corridor?.midMarketRate ?? FALLBACK_MID_RATES[key] ?? 1.15;

  const benchmarkBankWireFee = 45;
  const benchmarkCost = benchmarkBankWireFee + (amount - benchmarkBankWireFee) * 0.026;

  const fintechRate = mid * 0.9968;
  const fintechFees = 3.0 + amount * 0.0012;
  const fintechNet = (amount - fintechFees) * fintechRate;
  const fintechSavings = benchmarkCost - (fintechFees + (amount - fintechFees) * (1 - fintechRate / mid));

  const localRate = mid * 0.9955;
  const localFees = 4.5 + amount * 0.0008;
  const localNet = (amount - localFees) * localRate;

  const swiftRate = mid * 0.976;
  const swiftFees = 45.0 + amount * 0.0015;
  const swiftNet = (amount - swiftFees) * swiftRate;

  const routes: EvaluatedRoute[] = [
    {
      railId: 'fintech',
      name: 'Airwallex Treasury Rail',
      railType: 'FINTECH_PARTNER',
      exchangeRate: Number(fintechRate.toFixed(4)),
      spreadBps: 28,
      fixedFee: 3.0,
      percentageFeeAmount: Number((amount * 0.0012).toFixed(2)),
      totalFees: Number(fintechFees.toFixed(2)),
      spreadCost: Number(((amount - fintechFees) * (1 - fintechRate / mid)).toFixed(2)),
      totalEffectiveCost: Number((fintechFees + (amount - fintechFees) * (1 - fintechRate / mid)).toFixed(2)),
      netLandingAmount: Number(fintechNet.toFixed(2)),
      estimatedHours: 4,
      reliabilityScore: 99.4,
      benchmarkBankCost: Number(benchmarkCost.toFixed(2)),
      savingsAmount: Number(fintechSavings.toFixed(2)),
      savingsPercentage: Number(((fintechSavings / benchmarkCost) * 100).toFixed(1)),
      platformProfitSplit: Number((Math.max(0, fintechSavings) * 0.2).toFixed(2)),
      corridor: key,
      badges: ['RECOMMENDED', 'BEST_RATE'],
      isRecommended: true,
    },
    {
      railId: 'local',
      name: 'Local Domestic Rail',
      railType: 'LOCAL_RAILS',
      exchangeRate: Number(localRate.toFixed(4)),
      spreadBps: 45,
      fixedFee: 4.5,
      percentageFeeAmount: Number((amount * 0.0008).toFixed(2)),
      totalFees: Number(localFees.toFixed(2)),
      spreadCost: Number(((amount - localFees) * (1 - localRate / mid)).toFixed(2)),
      totalEffectiveCost: Number((localFees + (amount - localFees) * (1 - localRate / mid)).toFixed(2)),
      netLandingAmount: Number(localNet.toFixed(2)),
      estimatedHours: 1.5,
      reliabilityScore: 99.1,
      benchmarkBankCost: Number(benchmarkCost.toFixed(2)),
      savingsAmount: Number((benchmarkCost - localFees).toFixed(2)),
      savingsPercentage: 91.5,
      platformProfitSplit: Number((Math.max(0, benchmarkCost - (localFees + (mid - localRate) * amount)) * 0.2).toFixed(2)),
      corridor: key,
      badges: ['FASTEST'],
      isRecommended: false,
    },
    {
      railId: 'swift',
      name: 'SWIFT Correspondent Network',
      railType: 'SWIFT',
      exchangeRate: Number(swiftRate.toFixed(4)),
      spreadBps: 240,
      fixedFee: 45.0,
      percentageFeeAmount: Number((amount * 0.0015).toFixed(2)),
      totalFees: Number(swiftFees.toFixed(2)),
      spreadCost: Number(((amount - swiftFees) * (1 - swiftRate / mid)).toFixed(2)),
      totalEffectiveCost: Number((swiftFees + (amount - swiftFees) * (1 - swiftRate / mid)).toFixed(2)),
      netLandingAmount: Number(swiftNet.toFixed(2)),
      estimatedHours: 48,
      reliabilityScore: 99.5,
      benchmarkBankCost: Number(benchmarkCost.toFixed(2)),
      savingsAmount: 0,
      savingsPercentage: 0,
      platformProfitSplit: 0,
      corridor: key,
      badges: [],
      isRecommended: false,
    },
  ];

  return {
    quoteId: `QTE-${Date.now()}`,
    sourceCurrency,
    targetCurrency,
    sourceAmount: amount,
    midMarketRate: mid,
    benchmarkStandardBank: {
      name: 'Tier-1 High Street Commercial Bank (SWIFT)',
      wireFee: benchmarkBankWireFee,
      spreadBps: 260,
      effectiveRate: Number((mid * 0.974).toFixed(4)),
      totalCost: Number(benchmarkCost.toFixed(2)),
      netLandingAmount: Number(Math.max(0, (amount - 45) * (mid * 0.974)).toFixed(2)),
      slaHours: 72,
    },
    monetizationModel: {
      plan: 'basis_point_split',
      retainerMonthly: 2000,
      basisPointSplitRate: 20,
      appliedFee: routes[0].platformProfitSplit,
    },
    expiresInSeconds: 120,
    routes,
  };
}

// ── Suppliers ─────────────────────────────────────────────────────
export async function fetchSuppliers(): Promise<Supplier[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/suppliers`, {
      headers: await authHeader(),
    });
    if (res.ok) {
      const json = await res.json();
      return json.data || MOCK_SUPPLIERS;
    }
  } catch {
    // fallback
  }
  return MOCK_SUPPLIERS;
}

export async function createSupplierApi(payload: {
  supplierName: string;
  contactEmail?: string;
  country: string;
  settlementCurrency: string;
  bankName: string;
  accountNumberOrIban: string;
  swiftBicOrRouting: string;
  category?: string;
  preferredRoutingStrategy?: 'LOWEST_COST' | 'FASTEST_DELIVERY' | 'MAX_RELIABILITY';
}): Promise<Supplier> {
  const token = await storage.getToken();
  if (!token) throw new Error('Authentication required to add a commercial supplier.');

  const res = await fetch(`${API_BASE_URL}/suppliers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to create commercial supplier.');
  return json.data;
}

// ── Analytics ─────────────────────────────────────────────────────
export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  const res = await fetch(`${API_BASE_URL}/transfers/analytics`, {
    headers: await authHeader(),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'Analytics are not available for this plan.');
  }
  if (!json.data) throw new Error('Analytics response was incomplete.');
  return json.data;
}

// ── Transfers ─────────────────────────────────────────────────────
export async function executeTransferApi(payload: unknown): Promise<unknown> {
  const token = await storage.getToken();
  if (!token) throw new Error('Authentication required to execute transfer');

  const res = await fetch(`${API_BASE_URL}/transfers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Transfer execution failed.');
  return json.data;
}

// ── Admin ─────────────────────────────────────────────────────────
export async function fetchAdminOverview(): Promise<AdminOverview> {
  const token = await storage.getToken();
  if (!token) throw new Error('Authentication required: Admin token missing.');

  const res = await fetch(`${API_BASE_URL}/admin/overview`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Access Denied: Requires Administrator Privileges.');
  return json.data;
}

export async function fetchPaymentAdminOverview(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/payments/admin/overview`, { headers: await authHeader() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load payment administration.');
  return json;
}

export async function fetchAdminDashboard(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/admin/dashboard`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load admin dashboard.');
  return json.data;
}

export async function fetchAdminRouterTransactions(limit = 25, search = ''): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/admin/transactions/router?limit=${limit}&search=${encodeURIComponent(search)}`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load router transactions.');
  return json.data || [];
}

export async function fetchAdminSubscriptionTransactions(limit = 25, search = ''): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/admin/transactions/subscriptions?limit=${limit}&search=${encodeURIComponent(search)}`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load subscription transactions.');
  return json;
}

export async function fetchAdminClients(search = '', limit = 25): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/admin/clients?limit=${limit}&search=${encodeURIComponent(search)}`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load clients.');
  return json.data || [];
}

export async function fetchAdminEnterprises(): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/admin/enterprises`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load enterprises.');
  return json.data || [];
}

export async function fetchAdminCorridors(): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/admin/corridors`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load corridors.');
  return json.data || [];
}

export async function fetchAdminIssues(search = ''): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/admin/issues?search=${encodeURIComponent(search)}`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load issues.');
  return json.data || {};
}

export async function fetchAdminAudit(): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/admin/audit`, { headers: await authJson() });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load audit.');
  return json.data || [];
}

export async function retryPaymentActivation(subscriptionId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/payments/admin/subscriptions/${subscriptionId}/activate/retry`, {
    method: 'POST',
    headers: await authHeader(),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to retry activation.');
  return json;
}

export async function createSubscription(planId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/payments/razorpay/subscription/create`, {
    method: 'POST',
    headers: await authJson(),
    body: JSON.stringify({ planId }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to start checkout.');
  return json;
}

export async function verifyPayment(paymentId: string, subscriptionId: string, signature: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/payments/razorpay/verify`, {
    method: 'POST',
    headers: await authJson(),
    body: JSON.stringify({ paymentId, subscriptionId, signature }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to verify checkout.');
  return json;
}

export async function fetchSubscriptionStatus(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/payments/subscription/status`, {
    headers: await authJson(),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to load subscription status.');
  return json;
}

export async function completePricingOnboarding(choice: 'starter' | 'skip'): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/payments/onboarding/complete`, {
    method: 'POST',
    headers: await authJson(),
    body: JSON.stringify({ choice }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to complete pricing onboarding.');
  return json;
}

export async function createCheckoutHandoff(): Promise<{ code: string; returnTo: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/checkout-handoff`, {
    method: 'POST',
    headers: await authJson(),
    body: JSON.stringify({ returnTo: '/pricing' }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Unable to prepare secure checkout.');
  return json;
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const token = await storage.getToken();
  if (!token) throw new Error('Authentication required: Admin token missing.');

  const res = await fetch(`${API_BASE_URL}/admin/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Access Denied: Requires Administrator Privileges.');
  return json.data;
}

export async function updateAdminUserPlan(
  id: string,
  payload: { role?: string; pricingPlan?: string; basisPointSplitRate?: number; isActive?: boolean }
): Promise<AdminUser> {
  const headers = await authJson();
  const res = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to update user plan');
  return json.data;
}

export async function updateAdminRailConfig(payload: UpdateRailPayload): Promise<unknown> {
  const headers = await authJson();
  const res = await fetch(`${API_BASE_URL}/admin/corridors/rail`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to update rail configuration');
  return json.data;
}

export async function createAdminCorridor(payload: {
  sourceCurrency: string;
  targetCurrency: string;
  midMarketRate: number;
}): Promise<unknown> {
  const headers = await authJson();
  const res = await fetch(`${API_BASE_URL}/admin/corridors`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to create corridor');
  return json.data;
}

export async function apiJson(path: string, method = 'GET', body?: object): Promise<any> {
  const token = await storage.getToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed.');
  return json;
}
