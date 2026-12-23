'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  TrendingDown,
  Clock,
  ShieldCheck,
  Zap,
  Building2,
  DollarSign,
  Layers,
  Sparkles,
  CheckCircle2,
  Send,
  RefreshCw,
  Info,
  LogIn,
  LogOut,
  User as UserIcon,
  Lock,
  Mail,
  Eye,
  EyeOff,
  X,
  AlertCircle,
  Sliders,
  ShieldAlert,
  Save,
  Server,
  Check,
  PlusCircle,
  ToggleLeft,
  ToggleRight,
  Download,
  Ticket,
  Crown,
} from 'lucide-react';
import {
  fetchCorridors,
  fetchCorridorsWithMeta,
  fetchRoutingQuote,
  fetchSuppliers,
  createSupplierApi,
  fetchAnalytics,
  loginApi,
  registerApi,
  getMeApi,
  executeTransferApi,
  fetchSubscriptionStatusApi,
  exportTransfersCsvApi,
  createSupportTicketApi,
  fetchAdminUsers,
  updateAdminUserPlan,
  updateAdminRailConfig,
  createAdminCorridor,
  requestPasswordResetApi,
  resetPasswordApi,
  verifyEmailApi,
  resendEmailVerificationApi,
  AuthResponse,
  API_BASE_URL,
} from '@/lib/api';
import {
  RateFeedCorridor,
  RoutingQuoteResponse,
  Supplier,
  AnalyticsSummary,
  EvaluatedRoute,
  AdminOverview,
  AdminUser,
  PlanEntitlements,
  SubscriptionPlanId,
  CustomRoutingRules,
} from '@/types/fx';
import { trackGA4Event, trackGA4EventOnce } from '@/lib/analytics';
import { PaymentAdminPanel } from '@/components/PaymentAdminPanel';
import { AdminWorkspace } from '@/components/AdminWorkspace';
import { PricingOnboardingOverlay } from '@/components/PricingOnboardingOverlay';

const STARTER_DEFAULT_ENTITLEMENTS: PlanEntitlements = {
  plan: 'starter',
  paidAccess: false,
  enterpriseAssigned: false,
  dashboardTier: 'basic',
  maxCorridors: 3,
  allowedCorridors: ['USD-EUR', 'USD-GBP', 'USD-INR'],
  spreadMonitoringLevel: 'basic',
  allowedStrategies: ['LOWEST_COST'],
  customRoutingRules: false,
  quoteLocking: false,
  quoteLockSeconds: 0,
  analyticsHistoryDays: 7,
  reportingTier: 'basic',
  exportReports: false,
  advancedReporting: false,
  maxTeamMembers: 1,
  apiAccessLevel: 'none',
  webhookIntegrations: false,
  supportTier: 'standard',
  features: ['route_evaluation', 'suppliers', 'transfer_audit'],
};

const RESEND_CODE_COOLDOWN_SECONDS = 60;

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<'router' | 'spreads' | 'suppliers' | 'analytics' | 'admin'>('router');
  const [corridors, setCorridors] = useState<RateFeedCorridor[]>([]);
  const [lockedCorridors, setLockedCorridors] = useState<Array<{ corridor: string; requiredPlan: SubscriptionPlanId }>>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  // User & Auth States
  const [currentUser, setCurrentUser] = useState<AuthResponse['user'] | null>(null);
  const [planEntitlements, setPlanEntitlements] = useState<PlanEntitlements>(STARTER_DEFAULT_ENTITLEMENTS);
  const [isPricingOverlayOpen, setIsPricingOverlayOpen] = useState(false);
  const [isFirstTimeOnboarding, setIsFirstTimeOnboarding] = useState(false);
  const [planBanner, setPlanBanner] = useState<{ text: string; isError?: boolean } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationBannerRef = useRef<HTMLDivElement>(null);
  const [authMode, setAuthMode] = useState<
    'login' | 'register' | 'verify-email' | 'forgot-password' | 'reset-password'
  >('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authCompanyName, setAuthCompanyName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [resetOtp, setResetOtp] = useState('');
  const [emailVerificationOtp, setEmailVerificationOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [isResendingCode, setIsResendingCode] = useState(false);
  const authSubmitInFlightRef = useRef(false);
  const signUpTrackedRef = useRef(false);

  // Router Form States
  const [sourceCurrency, setSourceCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('EUR');
  const [amount, setAmount] = useState<number>(100000);
  const [strategy, setStrategy] = useState<'LOWEST_COST' | 'FASTEST_DELIVERY' | 'MAX_RELIABILITY' | 'BALANCED'>('LOWEST_COST');
  const [quote, setQuote] = useState<RoutingQuoteResponse | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<EvaluatedRoute | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('INV-2026-904');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionSuccess, setExecutionSuccess] = useState<string | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [quoteCountdown, setQuoteCountdown] = useState<number>(120);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [quoteRefreshNotice, setQuoteRefreshNotice] = useState<string | null>(null);
  const [quoteErrorNotice, setQuoteErrorNotice] = useState<string | null>(null);
  const [useCustomRules, setUseCustomRules] = useState(false);
  const [customPreferredRail, setCustomPreferredRail] = useState<'ALL' | 'SWIFT' | 'LOCAL_RAILS' | 'FINTECH_PARTNER'>('ALL');
  const [customMaxHours, setCustomMaxHours] = useState<number>(24);
  const [customMinReliability, setCustomMinReliability] = useState<number>(99.0);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportNotice, setSupportNotice] = useState<string | null>(null);

  // Add Supplier Modal States
  const [isAddSupplierModalOpen, setIsAddSupplierModalOpen] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierEmail, setNewSupplierEmail] = useState('');
  const [newSupplierCountry, setNewSupplierCountry] = useState('DE');
  const [newSupplierCurrency, setNewSupplierCurrency] = useState('EUR');
  const [newSupplierBankName, setNewSupplierBankName] = useState('');
  const [newSupplierIban, setNewSupplierIban] = useState('');
  const [newSupplierSwift, setNewSupplierSwift] = useState('');
  const [newSupplierCategory, setNewSupplierCategory] = useState('Manufacturing & Hardware');
  const [newSupplierStrategy, setNewSupplierStrategy] = useState<'LOWEST_COST' | 'FASTEST_DELIVERY' | 'MAX_RELIABILITY'>('LOWEST_COST');
  const [isCreatingSupplier, setIsCreatingSupplier] = useState(false);
  const [addSupplierError, setAddSupplierError] = useState<string | null>(null);
  const [addSupplierSuccess, setAddSupplierSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (resendCountdown === 0) return;

    const timer = window.setTimeout(() => {
      setResendCountdown((seconds) => seconds - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  // Admin Panel States
  const [adminOverview, setAdminOverview] = useState<AdminOverview | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [selectedAdminCorridor, setSelectedAdminCorridor] = useState<string>('USD-EUR');
  const [adminEditableRails, setAdminEditableRails] = useState<any[]>([]);
  const [adminSavingRailId, setAdminSavingRailId] = useState<string | null>(null);
  const [adminNotification, setAdminNotification] = useState<string | null>(null);
  const [isAddingCorridor, setIsAddingCorridor] = useState(false);
  const [newCorridorSource, setNewCorridorSource] = useState('USD');
  const [newCorridorTarget, setNewCorridorTarget] = useState('JPY');
  const [newCorridorMid, setNewCorridorMid] = useState(153.25);

  useEffect(() => {
    const syncTabFromUrl = () => {
      const tab = new URL(window.location.href).searchParams.get('tab');
      if (tab && ['router', 'spreads', 'suppliers', 'analytics', 'admin'].includes(tab)) {
        setActiveTab(tab as typeof activeTab);
      }
    };
    syncTabFromUrl();
    window.addEventListener('popstate', syncTabFromUrl);
    return () => window.removeEventListener('popstate', syncTabFromUrl);
  }, []);

  // Auto-scroll up to notification or warning banners when triggered
  useEffect(() => {
    if (executionError || adminNotification || executionSuccess) {
      const timer = window.setTimeout(() => {
        if (notificationBannerRef.current) {
          notificationBannerRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);

      return () => window.clearTimeout(timer);
    }
  }, [executionError, adminNotification, executionSuccess]);

  useEffect(() => {
    if (!isProfileMenuOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsProfileMenuOpen(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isProfileMenuOpen]);

  const refreshWorkspaceData = async () => {
    const [corridorResult, supplierData, analyticsData] = await Promise.all([
      fetchCorridorsWithMeta(),
      fetchSuppliers(),
      fetchAnalytics(),
    ]);
    setCorridors(corridorResult.corridors);
    setLockedCorridors(corridorResult.meta?.lockedCorridors || []);
    if (corridorResult.meta?.entitlements) {
      setPlanEntitlements(corridorResult.meta.entitlements);
    }
    setSuppliers(supplierData);
    setAnalytics(analyticsData);
    if (supplierData.length > 0 && !selectedSupplierId) {
      setSelectedSupplierId(supplierData[0]._id);
    }
    if (corridorResult.corridors.length > 0) {
      setSelectedAdminCorridor(corridorResult.corridors[0].corridor);
      setAdminEditableRails(corridorResult.corridors[0].rails);
    }
  };

  // Load initial session and market data
  useEffect(() => {
    async function loadData() {
      const user = await getMeApi();
      if (user) {
        setCurrentUser(user);
        if (user.entitlements) {
          setPlanEntitlements(user.entitlements);
        }
        try {
          const status = await fetchSubscriptionStatusApi();
          if (status.entitlements) {
            setPlanEntitlements(status.entitlements);
          }
          if (status.onboarding && !status.onboarding.completed && !status.entitlements?.paidAccess) {
            setIsFirstTimeOnboarding(true);
            setIsPricingOverlayOpen(true);
          }
        } catch {
          if (user.pricingOnboardingCompleted === false && !user.entitlements?.paidAccess) {
            setIsFirstTimeOnboarding(true);
            setIsPricingOverlayOpen(true);
          }
        }
      }

      await refreshWorkspaceData();
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync admin editable rails when corridor changes
  useEffect(() => {
    const found = corridors.find((c) => c.corridor === selectedAdminCorridor);
    if (found) {
      setAdminEditableRails(JSON.parse(JSON.stringify(found.rails)));
    }
  }, [selectedAdminCorridor, corridors]);

  // Update quote on form changes
  useEffect(() => {
    let isCancelled = false;
    async function updateQuote() {
      const activeCustomRules: CustomRoutingRules | null =
        planEntitlements.customRoutingRules && useCustomRules
          ? {
              preferredRailType: customPreferredRail,
              maxEstimatedHours: customMaxHours,
              minReliabilityScore: customMinReliability,
            }
          : null;
      try {
        setQuoteErrorNotice(null);
        const q = await fetchRoutingQuote(
          sourceCurrency,
          targetCurrency,
          amount,
          strategy,
          activeCustomRules
        );
        if (!isCancelled) {
          setQuote(q);
          if (q.entitlements) {
            setPlanEntitlements(q.entitlements);
          }
          if (q.routes && q.routes.length > 0) {
            const recommended = q.routes.find((r) => r.isRecommended) || q.routes[0];
            setSelectedRoute(recommended);
          }
          setQuoteCountdown(q.quoteLockEnabled ? q.expiresInSeconds || 120 : 0);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setQuoteErrorNotice(err instanceof Error ? err.message : 'Unable to fetch routing quote for selected options.');
        }
      }
    }
    updateQuote();
    return () => {
      isCancelled = true;
    };
  }, [
    sourceCurrency,
    targetCurrency,
    amount,
    strategy,
    useCustomRules,
    customPreferredRail,
    customMaxHours,
    customMinReliability,
    planEntitlements.plan,
    planEntitlements.customRoutingRules,
  ]);

  // Quote countdown ticker
  useEffect(() => {
    if (quoteCountdown <= 0) return;
    const timer = setInterval(() => {
      setQuoteCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [quoteCountdown]);

  const handleGetLiveQuotes = async () => {
    setIsFetchingQuote(true);
    setQuoteRefreshNotice(null);
    setQuoteErrorNotice(null);
    const activeCustomRules: CustomRoutingRules | null =
      planEntitlements.customRoutingRules && useCustomRules
        ? {
            preferredRailType: customPreferredRail,
            maxEstimatedHours: customMaxHours,
            minReliabilityScore: customMinReliability,
          }
        : null;
    try {
      const q = await fetchRoutingQuote(sourceCurrency, targetCurrency, amount, strategy, activeCustomRules);
      setQuote(q);
      if (q.entitlements) {
        setPlanEntitlements(q.entitlements);
      }
      if (q.routes && q.routes.length > 0) {
        const recommended = q.routes.find((r) => r.isRecommended) || q.routes[0];
        setSelectedRoute(recommended);
      }
      setQuoteCountdown(q.quoteLockEnabled ? q.expiresInSeconds || 120 : 0);
      setQuoteRefreshNotice(
        q.quoteLockEnabled
          ? `Live rates refreshed & locked (${q.expiresInSeconds || 120}s) for ${sourceCurrency}-${targetCurrency} at ${new Date().toLocaleTimeString()}`
          : `Live rates refreshed for ${sourceCurrency}-${targetCurrency} at ${new Date().toLocaleTimeString()}`
      );
      setTimeout(() => setQuoteRefreshNotice(null), 4000);
    } catch (err: any) {
      setQuoteErrorNotice(err?.message || 'Unable to refresh quote with your current plan.');
    } finally {
      setIsFetchingQuote(false);
    }
  };

  const handleSelectSupplierForPayment = (supplier: Supplier) => {
    setSelectedSupplierId(supplier._id);
    setTargetCurrency(supplier.settlementCurrency);
    setActiveTab('router');
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsAuthModalOpen(true);
      setAuthError('Please sign in before adding commercial suppliers.');
      return;
    }

    if (!newSupplierName.trim()) {
      setAddSupplierError('Supplier company name is required.');
      return;
    }
    if (!newSupplierBankName.trim() || !newSupplierIban.trim() || !newSupplierSwift.trim()) {
      setAddSupplierError('Bank name, account/IBAN, and SWIFT/BIC are required for payment routing.');
      return;
    }

    setIsCreatingSupplier(true);
    setAddSupplierError(null);
    setAddSupplierSuccess(null);

    try {
      const created = await createSupplierApi({
        supplierName: newSupplierName.trim(),
        contactEmail: newSupplierEmail.trim() || undefined,
        country: newSupplierCountry.trim().toUpperCase(),
        settlementCurrency: newSupplierCurrency.trim().toUpperCase(),
        bankName: newSupplierBankName.trim(),
        accountNumberOrIban: newSupplierIban.trim(),
        swiftBicOrRouting: newSupplierSwift.trim(),
        category: newSupplierCategory.trim() || 'General Commercial',
        preferredRoutingStrategy: newSupplierStrategy,
      });

      // Refresh suppliers list
      const refreshedSuppliers = await fetchSuppliers();
      setSuppliers(refreshedSuppliers);
      setSelectedSupplierId(created._id);
      setTargetCurrency(created.settlementCurrency);

      // Reset form
      setNewSupplierName('');
      setNewSupplierEmail('');
      setNewSupplierBankName('');
      setNewSupplierIban('');
      setNewSupplierSwift('');
      setAddSupplierSuccess(`Supplier "${created.supplierName}" registered successfully!`);
      setTimeout(() => {
        setIsAddSupplierModalOpen(false);
        setAddSupplierSuccess(null);
      }, 1200);
    } catch (err: any) {
      setAddSupplierError(err.message || 'Failed to create commercial supplier.');
    } finally {
      setIsCreatingSupplier(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitInFlightRef.current) return;

    authSubmitInFlightRef.current = true;
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);

    try {
      if (authMode === 'forgot-password') {
        const message = await requestPasswordResetApi(authEmail.trim());
        setAuthMode('reset-password');
        setResendCountdown(RESEND_CODE_COOLDOWN_SECONDS);
        setAuthNotice(message);
        return;
      }

      if (authMode === 'reset-password') {
        const message = await resetPasswordApi({
          email: authEmail.trim(),
          otp: resetOtp.trim(),
          password: newPassword,
        });
        setAuthMode('login');
        setAuthPassword('');
        setResetOtp('');
        setNewPassword('');
        setShowNewPassword(false);
        setAuthNotice(message);
        return;
      }

      if (authMode === 'verify-email') {
        const res = await verifyEmailApi({
          email: authEmail.trim(),
          otp: emailVerificationOtp.trim(),
        });
        setCurrentUser(res.user);
        if (res.user.entitlements) {
          setPlanEntitlements(res.user.entitlements);
        }
        setIsAuthModalOpen(false);
        setAuthNotice(null);
        await refreshWorkspaceData();

        if (res.user.pricingOnboardingCompleted === false && !res.user.entitlements?.paidAccess) {
          setIsFirstTimeOnboarding(true);
          setIsPricingOverlayOpen(true);
        }
        return;
      }

      let res: AuthResponse;
      if (authMode === 'login') {
        res = await loginApi(authEmail, authPassword);
      } else if (authMode === 'register') {
        const message = await registerApi({
          name: authName,
          email: authEmail,
          password: authPassword,
          companyName: authCompanyName,
        });
        if (!signUpTrackedRef.current) {
          signUpTrackedRef.current = true;
          trackGA4EventOnce('sign_up', 'ga4_sign_up_session');
        }
        setAuthMode('verify-email');
        setEmailVerificationOtp('');
        setResendCountdown(RESEND_CODE_COOLDOWN_SECONDS);
        setAuthNotice(message);
        return;
      } else {
        throw new Error('Unsupported authentication mode.');
      }

      if (authMode === 'login') {
        trackGA4Event('login');
      }

      setCurrentUser(res.user);
      if (res.user.entitlements) {
        setPlanEntitlements(res.user.entitlements);
      }
      setIsAuthModalOpen(false);
      setAuthNotice(null);
      await refreshWorkspaceData();

      if (res.user.pricingOnboardingCompleted === false && !res.user.entitlements?.paidAccess) {
        setIsFirstTimeOnboarding(true);
        setIsPricingOverlayOpen(true);
      }
      return;
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      authSubmitInFlightRef.current = false;
      setAuthLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (authLoading || isResendingCode || resendCountdown > 0) return;

    setIsResendingCode(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const message =
        authMode === 'forgot-password' || authMode === 'reset-password'
          ? await requestPasswordResetApi(authEmail.trim())
          : await resendEmailVerificationApi(authEmail.trim());
      setAuthNotice(message);
      setResendCountdown(RESEND_CODE_COOLDOWN_SECONDS);
      if (authMode === 'login') {
        setAuthMode('verify-email');
        setEmailVerificationOtp('');
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unable to resend the verification code.');
    } finally {
      setIsResendingCode(false);
    }
  };

  const handleLogout = () => {
    void fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).catch(() => undefined);
    localStorage.removeItem('token');
    setCurrentUser(null);
    setPlanEntitlements(STARTER_DEFAULT_ENTITLEMENTS);
    setIsPricingOverlayOpen(false);
    setIsFirstTimeOnboarding(false);
    setPlanBanner(null);
    setUseCustomRules(false);
    setStrategy('LOWEST_COST');
    setIsProfileMenuOpen(false);
    if (activeTab === 'admin') {
      setActiveTab('router');
    }
    void refreshWorkspaceData();
  };

  const handleOpenPricing = () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      setAuthError('Sign in or create an account to choose or upgrade a plan.');
      return;
    }
    setIsFirstTimeOnboarding(currentUser.pricingOnboardingCompleted === false && !planEntitlements.paidAccess);
    setIsPricingOverlayOpen(true);
  };

  const handleExportCsv = async () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      setAuthError('Please sign in to export transfer reports.');
      return;
    }
    if (!planEntitlements.exportReports) {
      setPlanBanner({
        text: 'CSV report export is included in Growth ($19/mo) and Business ($49/mo). Upgrade your plan to export audited transfers.',
        isError: false,
      });
      return;
    }
    setIsExportingCsv(true);
    try {
      await exportTransfersCsvApi();
      setExecutionSuccess(`Exported ${planEntitlements.analyticsHistoryDays}-day transfer audit CSV report.`);
    } catch (err: unknown) {
      setPlanBanner({
        text: err instanceof Error ? err.message : 'Unable to export CSV report.',
        isError: true,
      });
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleSubmitSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsAuthModalOpen(true);
      setAuthError('Please sign in to submit a treasury support request.');
      return;
    }
    if (!supportSubject.trim() || !supportMessage.trim()) return;
    setSupportSubmitting(true);
    setSupportNotice(null);
    try {
      const ticket = await createSupportTicketApi({
        subject: supportSubject.trim(),
        message: supportMessage.trim(),
      });
      setSupportSubject('');
      setSupportMessage('');
      setSupportNotice(
        `Ticket ${ticket.reference} submitted under ${
          ticket.priority === 'priority' ? 'Priority Business Support' : 'Standard Support'
        } queue.`
      );
    } catch (err: unknown) {
      setPlanBanner({
        text: err instanceof Error ? err.message : 'Unable to submit support ticket.',
        isError: true,
      });
    } finally {
      setSupportSubmitting(false);
    }
  };

  const handleExecuteTransfer = async () => {
    if (!selectedRoute) return;

    if (!currentUser) {
      setIsAuthModalOpen(true);
      setAuthError('Please sign in to dispatch and record transfers.');
      return;
    }

    setIsExecuting(true);
    setExecutionError(null);

    try {
      const targetSupplier = suppliers.find((s) => s._id === selectedSupplierId) || suppliers[0];

      if (!targetSupplier || !targetSupplier._id || targetSupplier._id === 'sup_1') {
        setIsExecuting(false);
        setExecutionError('Please select or add a commercial supplier before dispatching a transfer.');
        setIsAddSupplierModalOpen(true);
        return;
      }

      await executeTransferApi({
        supplierId: targetSupplier._id,
        invoiceNumber,
        sourceCurrency,
        sourceAmount: amount,
        targetCurrency,
        netLandingAmount: selectedRoute.netLandingAmount,
        routingDecision: {
          strategy,
          selectedRailId: selectedRoute.railId,
          selectedRailName: selectedRoute.name,
          selectedRailType: selectedRoute.railType,
        },
        pricingBreakdown: {
          midMarketRate: quote?.midMarketRate || 1.0,
          effectiveRate: selectedRoute.exchangeRate,
          spreadBps: selectedRoute.spreadBps,
          fixedFee: selectedRoute.fixedFee,
          percentageFeeAmount: selectedRoute.percentageFeeAmount,
          totalFeeSourceCurrency: selectedRoute.totalFees,
          benchmarkBankCost: selectedRoute.benchmarkBankCost,
          savedAmountSourceCurrency: selectedRoute.savingsAmount,
          profitSplitTake: selectedRoute.platformProfitSplit,
        },
        deliveryEstimateHours: selectedRoute.estimatedHours,
      });

      setExecutionSuccess(
        `Dispatched ${sourceCurrency} ${amount.toLocaleString()} to ${
          targetSupplier?.supplierName || 'Supplier'
        } via ${selectedRoute.name}! Recipient will receive ${targetCurrency} ${selectedRoute.netLandingAmount.toLocaleString()}.`
      );

      const updatedAnalytics = await fetchAnalytics();
      setAnalytics(updatedAnalytics);
    } catch (err: any) {
      setExecutionError(err.message || 'Failed to dispatch transfer.');
    } finally {
      setIsExecuting(false);
    }
  };

  // Admin Actions
  const handleSaveRailTuning = async (railId: string) => {
    setAdminSavingRailId(railId);
    setAdminNotification(null);

    const targetRail = adminEditableRails.find((r) => r.railId === railId);
    if (!targetRail) return;

    try {
      await updateAdminRailConfig({
        corridor: selectedAdminCorridor,
        railId,
        spreadBps: Number(targetRail.spreadBps),
        fixedFee: Number(targetRail.fixedFee),
        percentageFee: Number(targetRail.percentageFee),
        estimatedHours: Number(targetRail.estimatedHours),
        isActive: Boolean(targetRail.isActive),
      });

      // Refresh corridor data everywhere
      const updatedCorridors = await fetchCorridors();
      setCorridors(updatedCorridors);

      // Re-trigger quote calculation
      const updatedQuote = await fetchRoutingQuote(sourceCurrency, targetCurrency, amount, strategy);
      setQuote(updatedQuote);

      setAdminNotification(`Successfully updated ${targetRail.name} on corridor ${selectedAdminCorridor}!`);
    } catch (err: any) {
      setAdminNotification(`Update notice: ${err.message || 'Config saved to local session'}`);
    } finally {
      setAdminSavingRailId(null);
    }
  };

  const handleUpdateUserPlan = async (userId: string, plan: 'fixed_retainer' | 'basis_point_split', bpsRate: number) => {
    try {
      await updateAdminUserPlan(userId, { pricingPlan: plan, basisPointSplitRate: bpsRate });
      const updatedUsers = await fetchAdminUsers();
      setAdminUsers(updatedUsers);
      setAdminNotification('Corporate client billing plan updated successfully.');
    } catch (err: any) {
      setAdminNotification(`Client update notice: ${err.message}`);
    }
  };

  const handleCreateNewCorridor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAdminCorridor({
        sourceCurrency: newCorridorSource.toUpperCase(),
        targetCurrency: newCorridorTarget.toUpperCase(),
        midMarketRate: Number(newCorridorMid),
      });

      const updatedCorridors = await fetchCorridors();
      setCorridors(updatedCorridors);
      setSelectedAdminCorridor(`${newCorridorSource.toUpperCase()}-${newCorridorTarget.toUpperCase()}`);
      setIsAddingCorridor(false);
      setAdminNotification(`Provisioned new corridor ${newCorridorSource}-${newCorridorTarget}!`);
    } catch (err: any) {
      setAdminNotification(`Corridor notice: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
            <Link
              href="/"
              title="Return to Cross-Border FX overview"
              className="h-10 w-10 shrink-0 overflow-hidden rounded-xl hover:opacity-90 transition"
            >
              <img src="/cfx-logo.png" alt="CFX" className="h-full w-full object-contain" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link href="/" className="font-bold text-base sm:text-lg tracking-tight text-white truncate hover:text-emerald-300 transition">
                  Cross-Border FX
                </Link>
                <span className="hidden sm:inline-flex text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium shrink-0">
                  Router v2.4
                </span>
                {currentUser?.role === 'admin' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    SUPER ADMIN
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-xs text-slate-400 truncate">Multi-Rail Spread Tracking & Remittance Engine</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenPricing}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400/60 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Crown className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span className="hidden md:inline">
                {planEntitlements.paidAccess ? `Plan: ${planEntitlements.plan.toUpperCase()}` : 'Pricing / Upgrade'}
              </span>
              <span className="md:hidden">
                {planEntitlements.paidAccess ? planEntitlements.plan.toUpperCase() : 'Plans'}
              </span>
            </button>

            <div className="hidden lg:flex items-center gap-2 bg-slate-800/80 border border-slate-700/60 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-400">Monetization:</span>
              <span className="text-cyan-400 font-semibold">$2,000/mo or 20 bps Profit Split</span>
            </div>

            {/* User Profile / Login Toggle */}
            {currentUser ? (
              <div className="relative border-l border-slate-800 pl-2 sm:pl-4" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen((open) => !open)}
                  aria-label="Open profile"
                  aria-expanded={isProfileMenuOpen}
                  className="min-h-11 min-w-11 flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-2 sm:px-3 text-slate-300 hover:border-emerald-500/40 hover:text-white transition"
                >
                  <span
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold border ${
                      currentUser.role === 'admin'
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    }`}
                  >
                    <UserIcon className="h-4 w-4" />
                  </span>
                  <span className="hidden sm:inline text-xs font-medium">Profile</span>
                </button>
                {isProfileMenuOpen && (
                  <div
                    role="dialog"
                    aria-label="Your profile"
                    className="absolute right-0 top-full z-[60] mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
                  >
                    <div className="mb-3">
                      <p className="text-sm font-semibold text-white">{currentUser.name}</p>
                      <p className="mt-1 break-all text-xs text-slate-400">{currentUser.email}</p>
                      {currentUser.companyName?.trim() && (
                        <p className="mt-2 text-xs text-slate-300">{currentUser.companyName}</p>
                      )}
                      <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        Active Tier: {planEntitlements.plan}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          handleOpenPricing();
                        }}
                        className="min-h-10 w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Pricing &amp; Upgrade Plans
                      </button>
                      <Link
                        href="/billing"
                        className="min-h-10 w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
                      >
                        Billing &amp; Invoices
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="min-h-11 w-full flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-sm font-medium text-rose-300 hover:bg-rose-500/20 transition"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 border-l border-slate-800 pl-2 sm:pl-4">
                <span className="text-[11px] text-amber-400/90 hidden sm:inline-block bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                  Guest Preview
                </span>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="min-h-11 min-w-24 flex items-center justify-center gap-1.5 px-3 sm:px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-semibold text-sm transition shadow-sm"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tab Controls */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-1 border-t border-slate-800/60 overflow-x-auto">
          {[
            { id: 'router', label: 'Dynamic Remittance Router', icon: Zap },
            { id: 'spreads', label: 'Multi-Rail Spread Matrix', icon: TrendingDown },
            { id: 'suppliers', label: 'Commercial Suppliers', icon: Building2 },
            { id: 'analytics', label: 'Savings & Profit Split Audit', icon: DollarSign },
            ...(currentUser?.role === 'admin'
              ? [{ id: 'admin', label: 'Admin Control Center', icon: Sliders, isSpecial: true }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  const nextTab = tab.id as typeof activeTab;
                  setActiveTab(nextTab);
                  const url = new URL(window.location.href);
                  url.searchParams.set('tab', nextTab);
                  window.history.pushState({}, '', url);
                  setExecutionSuccess(null);
                  setExecutionError(null);
                  setAdminNotification(null);
                }}
                className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
                  isActive
                    ? tab.isSpecial
                      ? 'border-purple-500 text-purple-300 bg-purple-500/10'
                      : 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? (tab.isSpecial ? 'text-purple-400' : 'text-emerald-400') : 'text-slate-500'}`} />
                {tab.label}
                {tab.isSpecial && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Admin
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Banner Alert Anchor & Container */}
        <div ref={notificationBannerRef} className="scroll-mt-24 space-y-4">
          {/* Banner Alert for Dispatched Payments */}
          {executionSuccess && (
            <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/50 ring-1 ring-emerald-500/30 text-emerald-300 flex items-start gap-3 shadow-xl animate-in fade-in transition duration-200">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-sm">Remittance Successfully Routed & Dispatched</p>
                <p className="text-xs text-emerald-400/90 mt-1">{executionSuccess}</p>
              </div>
              <button
                onClick={() => setExecutionSuccess(null)}
                className="text-emerald-400 hover:text-emerald-200 text-xs px-2 py-1 font-medium transition"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Banner Alert for Admin Notifications */}
          {adminNotification && (
            <div className="p-4 rounded-xl bg-purple-950/80 border border-purple-500/50 ring-1 ring-purple-500/30 text-purple-200 flex items-start gap-3 shadow-xl animate-in fade-in transition duration-200">
              <Info className="h-5 w-5 text-purple-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-sm">Admin Control Notification</p>
                <p className="text-xs text-purple-300/90 mt-1">{adminNotification}</p>
              </div>
              <button
                onClick={() => setAdminNotification(null)}
                className="text-purple-400 hover:text-purple-200 text-xs px-2 py-1 font-medium transition"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Plan & Checkout Status Banner */}
          {planBanner && (
            <div
              role="status"
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 shadow-xl ${
                planBanner.isError
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-200'
                  : 'bg-emerald-950/75 border-emerald-500/40 text-emerald-200'
              }`}
            >
              <div className="flex items-start gap-2.5 flex-1">
                {planBanner.isError ? (
                  <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <Ticket className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <p className="text-xs sm:text-sm leading-5">{planBanner.text}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenPricing}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
                >
                  Open Plans
                </button>
                <button
                  type="button"
                  onClick={() => setPlanBanner(null)}
                  className="text-xs px-2 py-1 text-slate-300 hover:text-white transition"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Banner Alert for Execution Errors */}
          {executionError && (
            <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-500/50 ring-1 ring-rose-500/30 text-rose-300 flex items-start gap-3 shadow-xl animate-in fade-in transition duration-200">
              <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-sm">Transfer Execution Notice</p>
                <p className="text-xs text-rose-400/90 mt-1">{executionError}</p>
              </div>
              <button
                onClick={() => setExecutionError(null)}
                className="text-rose-400 hover:text-rose-200 text-xs px-2 py-1 font-medium transition"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: DYNAMIC REMITTANCE ROUTER */}
        {activeTab === 'router' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-emerald-400" />
                    <h2 className="font-semibold text-white text-base">Transfer Parameters</h2>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                    {planEntitlements.quoteLocking
                      ? `Quote Locks in ${quoteCountdown}s`
                      : 'Quote Locking: Growth+'}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-300">
                      Target Commercial Supplier
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          setIsAuthModalOpen(true);
                          setAuthError('Please sign in before adding commercial suppliers.');
                        } else {
                          setIsAddSupplierModalOpen(true);
                        }
                      }}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 transition"
                    >
                      <PlusCircle className="h-3 w-3" />
                      + Add Supplier
                    </button>
                  </div>
                  {suppliers.length > 0 ? (
                    <select
                      value={selectedSupplierId}
                      onChange={(e) => {
                        setSelectedSupplierId(e.target.value);
                        const s = suppliers.find((sup) => sup._id === e.target.value);
                        if (s) setTargetCurrency(s.settlementCurrency);
                      }}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {suppliers.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.supplierName} ({s.country} • {s.settlementCurrency})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="bg-slate-800/80 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between">
                      <span className="text-xs text-amber-300/90">No commercial suppliers registered yet.</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            setIsAuthModalOpen(true);
                            setAuthError('Please sign in before adding commercial suppliers.');
                          } else {
                            setIsAddSupplierModalOpen(true);
                          }
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition"
                      >
                        + Add First Supplier
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Sending Currency</label>
                    <select
                      value={sourceCurrency}
                      onChange={(e) => setSourceCurrency(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="USD">USD - US Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Payout Currency</label>
                    <select
                      value={targetCurrency}
                      onChange={(e) => setTargetCurrency(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="EUR">EUR - Euro</option>
                      <option value="INR">INR - Indian Rupee</option>
                      <option value="GBP">GBP - British Pound</option>
                      <option value="SGD">SGD - Singapore Dollar {!planEntitlements.paidAccess ? '(Growth+)' : ''}</option>
                      <option value="BRL">BRL - Brazilian Real {!planEntitlements.paidAccess ? '(Growth+)' : ''}</option>
                      <option value="JPY">JPY - Japanese Yen {!planEntitlements.paidAccess ? '(Growth+)' : ''}</option>
                      <option value="MXN">MXN - Mexican Peso {!planEntitlements.paidAccess ? '(Growth+)' : ''}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-medium text-slate-300">Transfer Amount ({sourceCurrency})</label>
                    <span className="text-[11px] text-slate-400">Interbank Mid: 1 {sourceCurrency} = {quote?.midMarketRate || '—'} {targetCurrency}</span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 font-semibold">
                      $
                    </div>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(Math.max(100, Number(e.target.value)))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="flex gap-2 mt-2">
                    {[25000, 50000, 100000, 250000].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => setAmount(preset)}
                        className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                          amount === preset
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ${(preset / 1000).toFixed(0)}k
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Dynamic Routing Priority Strategy
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'LOWEST_COST', label: 'Lowest Cost', icon: TrendingDown, desc: 'Maximum net landed' },
                      { id: 'FASTEST_DELIVERY', label: 'Instant Rails', icon: Zap, desc: 'Sub-hour SLA' },
                      { id: 'MAX_RELIABILITY', label: 'Max Reliability', icon: ShieldCheck, desc: '99.5%+ Tier-1' },
                      { id: 'BALANCED', label: 'Balanced', icon: Sparkles, desc: 'Cost & speed blend' },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const isSel = strategy === opt.id;
                      const isAllowed = planEntitlements.allowedStrategies.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            if (!isAllowed) {
                              setPlanBanner({
                                text: `${opt.label} routing requires Growth ($19/mo) or Business ($49/mo). Starter includes Lowest Cost routing.`,
                                isError: false,
                              });
                              return;
                            }
                            setStrategy(opt.id as typeof strategy);
                          }}
                          className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                            !isAllowed
                              ? 'bg-slate-900/40 border-slate-800 text-slate-500 hover:border-amber-500/40'
                              : isSel
                              ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-sm shadow-emerald-500/10'
                              : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-medium text-xs">
                            <span className="flex items-center gap-1.5">
                              <Icon className={`h-3.5 w-3.5 ${isSel && isAllowed ? 'text-emerald-400' : 'text-slate-400'}`} />
                              <span className={isSel && isAllowed ? 'text-emerald-300' : 'text-slate-300'}>{opt.label}</span>
                            </span>
                            {!isAllowed && <Lock className="h-3 w-3 text-amber-400" aria-hidden="true" />}
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1">
                            {isAllowed ? opt.desc : 'Growth+ plan'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Commercial Invoice Ref</label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g. INV-2026-904"
                  />
                </div>

                {/* Custom Routing Rules (Business Plan) */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                      Custom Routing Rules
                    </span>
                    {planEntitlements.customRoutingRules ? (
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-cyan-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useCustomRules}
                          onChange={(e) => setUseCustomRules(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500"
                        />
                        Enable Rules
                      </label>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenPricing}
                        className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 hover:text-amber-200"
                      >
                        Business Plan
                      </button>
                    )}
                  </div>
                  {planEntitlements.customRoutingRules && useCustomRules ? (
                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div>
                        <label className="block text-slate-400 mb-1">Rail Type</label>
                        <select
                          value={customPreferredRail}
                          onChange={(e) => setCustomPreferredRail(e.target.value as any)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-slate-200"
                        >
                          <option value="ALL">Any</option>
                          <option value="FINTECH_PARTNER">Fintech</option>
                          <option value="LOCAL_RAILS">Local</option>
                          <option value="SWIFT">SWIFT</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Max SLA (h)</label>
                        <input
                          type="number"
                          min={1}
                          max={168}
                          value={customMaxHours}
                          onChange={(e) => setCustomMaxHours(Math.max(1, Number(e.target.value)))}
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Min Rel %</label>
                        <input
                          type="number"
                          step="0.1"
                          min={90}
                          max={100}
                          value={customMinReliability}
                          onChange={(e) => setCustomMinReliability(Math.min(100, Number(e.target.value)))}
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-slate-200"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      {planEntitlements.customRoutingRules
                        ? 'Filter rails by preferred type, maximum settlement SLA hours, and minimum reliability.'
                        : 'Filter by rail type, max settlement SLA, and minimum reliability on Business ($49/mo).'}
                    </p>
                  )}
                </div>

                {quoteErrorNotice && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-amber-200 text-xs flex items-center justify-between gap-2">
                    <span>{quoteErrorNotice}</span>
                    <button
                      type="button"
                      onClick={handleOpenPricing}
                      className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 font-semibold text-slate-950 hover:bg-amber-300"
                    >
                      Upgrade
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGetLiveQuotes}
                  disabled={isFetchingQuote}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${isFetchingQuote ? 'animate-spin' : ''}`} />
                  {isFetchingQuote ? 'Fetching Live Rates...' : 'Get Live Quotes'}
                </button>

                {quoteRefreshNotice && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{quoteRefreshNotice}</span>
                  </div>
                )}
              </div>

              {quote && (
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-slate-500" />
                      Traditional Bank SWIFT Benchmark
                    </span>
                    <span className="text-red-400 font-semibold">260 bps hidden spread + $45 wire</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-t border-slate-800">
                    <span className="text-slate-400">Bank SWIFT Net Landed:</span>
                    <span className="font-mono text-slate-300">
                      {targetCurrency} {quote.benchmarkStandardBank.netLandingAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-t border-slate-800">
                    <span className="text-slate-400">Commercial Bank Wire SLA:</span>
                    <span className="text-slate-400">48 - 72 Business Hours</span>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <Layers className="h-4 w-4 text-emerald-400" />
                    Multi-Rail Spread & Route Evaluation
                  </h2>
                  <p className="text-xs text-slate-400">
                    Ranked dynamically across SWIFT, Local domestic clearing, and Fintech partners
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGetLiveQuotes}
                  disabled={isFetchingQuote}
                  title="Click to refresh live rates immediately"
                  className="text-xs text-slate-300 hover:text-emerald-400 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 rounded-lg px-3 py-1.5 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 text-emerald-400 ${isFetchingQuote ? 'animate-spin' : ''}`} />
                  <span>{isFetchingQuote ? 'Refreshing...' : 'Refresh Quotes'}</span>
                </button>
              </div>

              <div className="space-y-4">
                {quote?.routes?.map((route) => {
                  const isSelected = selectedRoute?.railId === route.railId;
                  const isOptimal = route.isRecommended;

                  return (
                    <div
                      key={route.railId}
                      aria-disabled={route.isActive === false}
                      onClick={() => route.isActive !== false && setSelectedRoute(route)}
                      className={`relative rounded-2xl p-5 transition border ${
                        route.isActive === false
                          ? 'cursor-not-allowed bg-slate-900/40 border-rose-500/40 opacity-70'
                          : isSelected
                          ? 'bg-slate-900 border-emerald-500 shadow-xl shadow-emerald-950/20 ring-1 ring-emerald-500/50'
                          : 'cursor-pointer bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {route.isActive === false && (
                        <p role="status" className="mb-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">
                          This rail is temporarily disabled by the administrator. It will open again soon.
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${
                              route.railType === 'LOCAL_RAILS'
                                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                                : route.railType === 'FINTECH_PARTNER'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}
                          >
                            {route.railType.replace('_', ' ')}
                          </span>
                          <h3 className="font-semibold text-sm text-white">{route.name}</h3>
                        </div>

                        <div className="flex items-center gap-2">
                          {isOptimal && (
                            <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                              <Sparkles className="h-3 w-3" />
                              Optimal Route
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                            Spread: {route.spreadBps} bps
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-800/70 text-xs">
                        <div>
                          <p className="text-slate-400 text-[11px]">Net Payout Amount</p>
                          <p className="font-mono font-bold text-sm text-emerald-400 mt-0.5">
                            {targetCurrency} {route.netLandingAmount.toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <p className="text-slate-400 text-[11px]">Exchange Rate</p>
                          <p className="font-mono font-medium text-slate-200 mt-0.5">
                            1 {sourceCurrency} = {route.exchangeRate}
                          </p>
                        </div>

                        <div>
                          <p className="text-slate-400 text-[11px]">Direct Transfer Fee</p>
                          <p className="font-mono font-medium text-slate-200 mt-0.5">
                            ${route.totalFees.toFixed(2)}
                          </p>
                        </div>

                        <div>
                          <p className="text-slate-400 text-[11px]">Delivery SLA</p>
                          <p className="font-medium text-slate-200 mt-0.5 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-cyan-400" />
                            {route.estimatedHours < 2 ? '~1.5 hrs' : `${route.estimatedHours} hrs`}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-400 font-semibold flex items-center gap-1">
                            <TrendingDown className="h-3.5 w-3.5" />
                            Saves ${route.savingsAmount.toLocaleString()} ({route.savingsPercentage}%) vs High-Street Bank
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-slate-400">Platform Split:</span>
                          <span className="font-mono text-cyan-400 font-medium">
                            ${route.platformProfitSplit.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedRoute && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <p className="text-xs text-slate-400">Selected Execution Rail</p>
                      <p className="text-sm font-bold text-white flex items-center gap-2">
                        {selectedRoute.name}
                        <span className="text-xs font-normal text-emerald-400">
                          (Net: {targetCurrency} {selectedRoute.netLandingAmount.toLocaleString()})
                        </span>
                      </p>
                    </div>

                    <button
                      onClick={handleExecuteTransfer}
                      disabled={isExecuting || selectedRoute?.isActive === false}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 font-semibold text-sm text-slate-950 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition disabled:opacity-50"
                    >
                      {isExecuting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Locking FX & Dispatching...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Execute Transfer to Supplier
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MULTI-RAIL SPREAD MATRIX */}
        {activeTab === 'spreads' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Live Multi-Rail Spread Matrix</h2>
                <p className="text-xs text-slate-400">
                  Real-time spread markup comparisons ({planEntitlements.spreadMonitoringLevel} monitoring • {corridors.length} active corridor{corridors.length === 1 ? '' : 's'})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                  {planEntitlements.plan} tier
                </span>
                <div className="text-xs text-slate-400 flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                  <Info className="h-4 w-4 text-cyan-400" />
                  1 Basis Point (bps) = 0.01%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {corridors.map((c) => (
                <div key={c.corridor} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                    <span className="font-bold text-sm text-white">{c.corridor}</span>
                    <span className="text-xs font-mono text-slate-400">Mid-Market: {c.midMarketRate}</span>
                  </div>
                  {c.spreadAnalytics && (
                    <div className="flex items-center justify-between rounded-xl bg-cyan-500/10 border border-cyan-500/25 px-3 py-2 text-[11px] text-cyan-200">
                      <span>Best: {c.spreadAnalytics.minSpreadBps} bps</span>
                      <span>Range: {c.spreadAnalytics.spreadRangeBps} bps delta</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    {c.rails.map((rail) => (
                      <div key={rail.railId} className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50 text-xs space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-slate-200">{rail.name}</span>
                          <span className="font-mono font-bold text-emerald-400">{rail.exchangeRate}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] text-slate-400">
                          <span>Spread: <strong className="text-slate-300 font-mono">{rail.spreadBps} bps</strong></span>
                          <span>Fixed Fee: <strong className="text-slate-300 font-mono">${rail.fixedFee}</strong></span>
                          <span>SLA: <strong className="text-slate-300">{rail.estimatedHours}h</strong></span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full ${
                              rail.spreadBps > 100
                                ? 'bg-rose-500'
                                : rail.spreadBps > 40
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                            }`}
                            style={{ width: `${Math.min(100, (rail.spreadBps / 300) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {lockedCorridors.map((locked) => (
                <div
                  key={locked.corridor}
                  className="bg-slate-900/50 border border-dashed border-slate-700 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm text-slate-300">{locked.corridor}</span>
                    <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-slate-400">
                    Additional multi-rail FX spreads for {locked.corridor} are unlocked on Growth ($19/mo) and Business ($49/mo).
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenPricing}
                    className="w-full rounded-xl border border-emerald-500/35 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
                  >
                    Unlock Corridor
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: COMMERCIAL SUPPLIERS */}
        {activeTab === 'suppliers' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Commercial Suppliers & Beneficiaries</h2>
                <p className="text-xs text-slate-400">
                  International supplier directory with local rails, IBAN/SWIFT routing, and disbursement tracking
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    setIsAuthModalOpen(true);
                    setAuthError('Please sign in before adding commercial suppliers.');
                  } else {
                    setIsAddSupplierModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-semibold text-xs shadow-sm transition self-start sm:self-auto"
              >
                <PlusCircle className="h-4 w-4" />
                Add Commercial Supplier
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-800/80 text-slate-400 font-semibold border-b border-slate-700/80 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-6 py-4">Supplier / Beneficiary</th>
                      <th className="px-6 py-4">Country & Rail Currency</th>
                      <th className="px-6 py-4">Bank & Account / IBAN</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Routing Strategy</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {suppliers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center">
                          <Building2 className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                          <p className="text-slate-300 font-medium text-sm">No Commercial Suppliers Added Yet</p>
                          <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                            Onboard custom vendors or suppliers to execute multi-rail payments, compute real FX spreads, and settle invoices.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentUser) {
                                setIsAuthModalOpen(true);
                                setAuthError('Please sign in before adding commercial suppliers.');
                              } else {
                                setIsAddSupplierModalOpen(true);
                              }
                            }}
                            className="mt-4 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition"
                          >
                            + Add Commercial Supplier
                          </button>
                        </td>
                      </tr>
                    ) : (
                      suppliers.map((s) => (
                        <tr key={s._id} className="hover:bg-slate-800/40 transition">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-white text-sm">{s.supplierName}</p>
                            <p className="text-[11px] text-slate-400">{s.contactEmail}</p>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 font-medium text-slate-200">
                              {s.country} • {s.settlementCurrency}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-200">{s.bankName}</p>
                            <p className="text-[11px] font-mono text-slate-400">{s.accountNumberOrIban}</p>
                          </td>
                          <td className="px-6 py-4 text-slate-300">{s.category}</td>
                          <td className="px-6 py-4">
                            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                              {s.preferredRoutingStrategy.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleSelectSupplierForPayment(s)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-medium transition"
                            >
                              Route Payment
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SAVINGS & PROFIT SPLIT AUDIT */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Treasury Savings & Profit Split Audit</h2>
                <p className="text-xs text-slate-400">
                  Audited basis point savings realized against commercial bank SWIFT benchmarks • Window: Last{' '}
                  <span className="text-emerald-300 font-semibold">{analytics.historyWindowDays || planEntitlements.analyticsHistoryDays} days</span>{' '}
                  ({planEntitlements.plan.toUpperCase()} tier)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  disabled={isExportingCsv}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    planEntitlements.exportReports
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-500/40'
                  }`}
                >
                  {planEntitlements.exportReports ? (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  )}
                  {isExportingCsv
                    ? 'Exporting…'
                    : planEntitlements.exportReports
                    ? planEntitlements.advancedReporting
                      ? 'Export Advanced CSV'
                      : 'Export CSV Report'
                    : 'Export CSV (Growth+)'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <p className="text-xs text-slate-400">Total Routed Remittance Volume</p>
                <p className="text-2xl font-bold font-mono text-white mt-1">
                  ${analytics.totalVolumeUSD.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">{analytics.totalTransfers} transactions completed</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <p className="text-xs text-slate-400">Commercial Bank Cost Benchmark</p>
                <p className="text-2xl font-bold font-mono text-rose-400 mt-1">
                  ${analytics.totalBenchmarkCost.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">SWIFT fees + 260 bps hidden spread</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <p className="text-xs text-slate-400">Net Customer Treasury Savings</p>
                <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                  ${analytics.totalClientSavings.toLocaleString()}
                </p>
                <p className="text-[11px] text-emerald-400/80 mt-1">
                  {analytics.averageSavingsPercentage}% saved vs traditional wire
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <p className="text-xs text-slate-400">Monetization Profit Split Cut</p>
                <p className="text-2xl font-bold font-mono text-cyan-400 mt-1">
                  ${analytics.monetization.totalProfitSplitEarned.toLocaleString()}
                </p>
                <p className="text-[11px] text-cyan-400/80 mt-1">
                  Tier: $2,000/mo or 20 bps Profit Split
                </p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
              <h3 className="font-semibold text-sm text-white">Execution Rails Allocation</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300">Fintech Partner Rails</span>
                    <span className="text-emerald-400 font-mono font-bold">
                      {analytics.railBreakdown.FINTECH_PARTNER} transfers
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Airwallex & Wise for sub-4h commercial payments</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300">Local Domestic Rails</span>
                    <span className="text-cyan-400 font-mono font-bold">
                      {analytics.railBreakdown.LOCAL_RAILS} transfers
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">SEPA Instant, ACH & NEFT domestic clearing</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300">SWIFT Correspondent</span>
                    <span className="text-amber-400 font-mono font-bold">
                      {analytics.railBreakdown.SWIFT} transfer
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">High-value specialized jurisdiction wires</p>
                </div>
              </div>
            </div>

            {analytics.advancedMetrics && (
              <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-5 shadow-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-cyan-200">Business Advanced Spread & SLA Analytics</h3>
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    Business Tier
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-800/60 p-3 border border-slate-700/60">
                    <span className="text-slate-400">Portfolio Avg FX Spread</span>
                    <p className="text-lg font-mono font-bold text-white mt-0.5">
                      {analytics.advancedMetrics.averageSpreadBps} bps
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-800/60 p-3 border border-slate-700/60">
                    <span className="text-slate-400">Avg Settlement SLA</span>
                    <p className="text-lg font-mono font-bold text-white mt-0.5">
                      {analytics.advancedMetrics.averageDeliveryHours} hrs
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Plan Allocation & Payment Support Desk */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Workspace Entitlements Summary</h3>
                  <button
                    type="button"
                    onClick={handleOpenPricing}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    Compare Plans
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-800/50 p-3">
                    <dt className="text-slate-400">Allocated Team Seats</dt>
                    <dd className="font-semibold text-white mt-0.5">
                      {planEntitlements.maxTeamMembers} account seat{planEntitlements.maxTeamMembers === 1 ? '' : 's'} • Coming soon
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-800/50 p-3">
                    <dt className="text-slate-400">API / Webhook Tier</dt>
                    <dd className="font-semibold text-white mt-0.5">
                      {planEntitlements.apiAccessLevel === 'full'
                        ? 'Full API + Webhooks — Coming soon'
                        : planEntitlements.apiAccessLevel === 'limited'
                        ? 'Limited API — Coming soon'
                        : 'Not included'}
                    </dd>
                  </div>
                </dl>
                <p className="text-[11px] text-slate-500">
                  Team seat provisioning, self-service API keys, and webhook management are not operational.
                </p>
              </div>

              <form onSubmit={handleSubmitSupportTicket} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Treasury & Billing Support</h3>
                  <span
                    className={`text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border ${
                      planEntitlements.supportTier === 'priority'
                        ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {planEntitlements.supportTier === 'priority' ? 'Priority Queue' : 'Standard Queue'}
                  </span>
                </div>
                {supportNotice && (
                  <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                    {supportNotice}
                  </p>
                )}
                <input
                  type="text"
                  required
                  value={supportSubject}
                  onChange={(e) => setSupportSubject(e.target.value)}
                  placeholder="Subject (e.g. Corridor or invoice query)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <textarea
                  rows={2}
                  required
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Describe your request..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  disabled={supportSubmitting}
                  className="rounded-xl bg-slate-800 border border-slate-700 hover:border-emerald-500/40 px-3.5 py-2 text-xs font-semibold text-white transition disabled:opacity-50"
                >
                  {supportSubmitting ? 'Submitting…' : 'Submit Support Request'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 5: ADMIN CONTROL CENTER */}
        {activeTab === 'admin' && currentUser?.role !== 'admin' && (
          <div className="max-w-2xl mx-auto my-12 p-8 rounded-2xl bg-slate-900 border border-rose-500/30 text-center space-y-4 shadow-2xl animate-in fade-in">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">403 Forbidden • Access Denied</h2>
              <p className="text-sm text-slate-400 mt-2">
                The Admin Control Center is restricted to authorized platform operators with role <span className="font-mono text-rose-400">admin</span>.
                Guests and standard corporate treasury accounts cannot view or modify liquidity rails, profit splits, or user databases.
              </p>
            </div>
            <div className="pt-2 flex justify-center gap-3">
              <button
                onClick={() => setActiveTab('router')}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
              >
                Return to Remittance Router
              </button>
              <button
                onClick={() => {
                  setAuthEmail('');
                  setAuthPassword('');
                  setIsAuthModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition shadow-md shadow-purple-600/30 flex items-center gap-1.5"
              >
                <Lock className="h-3.5 w-3.5" />
                Sign In with Admin Account
              </button>
            </div>
          </div>
        )}

        {activeTab === 'admin' && currentUser?.role === 'admin' && (
          <AdminWorkspace />
        )}

        {activeTab === 'admin' && currentUser?.role === 'admin' && false && (
          <div className="space-y-8 animate-in fade-in">
            <PaymentAdminPanel />
            {/* Admin Header */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 p-6 rounded-2xl border border-purple-500/30">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold text-xs">
                    SYSTEM ADMINISTRATOR PANEL
                  </span>
                  <span className="text-xs text-slate-400">Real-Time Routing & Client Configuration</span>
                </div>
                <h2 className="text-xl font-bold text-white mt-1">Platform Control & Liquidity Tuner</h2>
              </div>
            </div>

            {/* Platform Revenue & Global Statistics */}
            {adminOverview && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <p className="text-xs text-slate-400">Total Platform Revenue (Run-rate)</p>
                  <p className="text-2xl font-bold font-mono text-purple-400 mt-1">
                    ${adminOverview!.totalPlatformRevenueUSD.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    ${adminOverview!.monthlyRetainerRunRate.toLocaleString()} Retainers + ${adminOverview!.totalProfitSplitEarned.toLocaleString()} Profit Splits
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <p className="text-xs text-slate-400">Total Commercial Volume Routed</p>
                  <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                    ${adminOverview!.totalVolumeUSD.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">{adminOverview!.totalTransfers} cross-border transactions</p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <p className="text-xs text-slate-400">Corporate Enterprise Accounts</p>
                  <p className="text-2xl font-bold font-mono text-cyan-400 mt-1">
                    {adminOverview!.totalUsers} Active
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {adminOverview!.retainerClientsCount} on $2k Retainer • {adminOverview!.bpsClientsCount} on Profit Split
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <p className="text-xs text-slate-400">Active Corridors & System Health</p>
                  <p className="text-2xl font-bold font-mono text-white mt-1">
                    {adminOverview!.activeCorridorsCount} Corridors
                  </p>
                  <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                    <Server className="h-3 w-3" />
                    Status: {adminOverview!.systemHealth.status} (RAM: {adminOverview!.systemHealth.memoryRssMb}MB)
                  </p>
                </div>
              </div>
            )}

            {/* SECTION 1: LIVE RAIL & SPREAD TUNER */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-4 border-b border-slate-800">
                <div>
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-purple-400" />
                    Live Rail Spread & SLA Tuner (Real-Time Margin Engine)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Adjust rail spread markups in basis points (bps) or toggle the emergency rail kill-switch.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-300 font-medium">Corridor:</label>
                  <select
                    value={selectedAdminCorridor}
                    onChange={(e) => setSelectedAdminCorridor(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                  >
                    {corridors.map((c) => (
                      <option key={c.corridor} value={c.corridor}>
                        {c.corridor} (Mid: {c.midMarketRate})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/80 text-slate-400 font-semibold border-b border-slate-700 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Rail Network</th>
                      <th className="px-4 py-3">Rail Category</th>
                      <th className="px-4 py-3">Spread (Basis Points)</th>
                      <th className="px-4 py-3">Fixed Wire Fee ($)</th>
                      <th className="px-4 py-3">Delivery SLA (Hours)</th>
                      <th className="px-4 py-3">Kill-Switch</th>
                      <th className="px-4 py-3 text-right">Apply</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {adminEditableRails.map((rail, idx) => (
                      <tr key={rail.railId} className="hover:bg-slate-800/30 transition">
                        <td className="px-4 py-3 font-semibold text-white">{rail.name}</td>
                        <td className="px-4 py-3">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            {rail.railType}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              max="1000"
                              value={rail.spreadBps}
                              onChange={(e) => {
                                const copy = [...adminEditableRails];
                                copy[idx].spreadBps = Number(e.target.value);
                                setAdminEditableRails(copy);
                              }}
                              className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-emerald-400 font-mono focus:outline-none focus:ring-1 focus:ring-purple-500"
                            />
                            <span className="text-slate-500 font-mono">bps</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <span className="text-slate-500">$</span>
                            <input
                              type="number"
                              step="0.5"
                              value={rail.fixedFee}
                              onChange={(e) => {
                                const copy = [...adminEditableRails];
                                copy[idx].fixedFee = Number(e.target.value);
                                setAdminEditableRails(copy);
                              }}
                              className="w-16 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-purple-500"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            step="0.5"
                            value={rail.estimatedHours}
                            onChange={(e) => {
                              const copy = [...adminEditableRails];
                              copy[idx].estimatedHours = Number(e.target.value);
                              setAdminEditableRails(copy);
                            }}
                            className="w-16 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-purple-500"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              const copy = [...adminEditableRails];
                              copy[idx].isActive = !copy[idx].isActive;
                              setAdminEditableRails(copy);
                            }}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                              rail.isActive !== false
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {rail.isActive !== false ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                            {rail.isActive !== false ? 'Active Rail' : 'Disabled'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleSaveRailTuning(rail.railId)}
                            disabled={adminSavingRailId === rail.railId}
                            className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium text-xs transition disabled:opacity-50 flex items-center gap-1.5 ml-auto"
                          >
                            {adminSavingRailId === rail.railId ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Save className="h-3.5 w-3.5" />
                            )}
                            Save
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 2: CORPORATE CLIENT ACCOUNTS & PRICING PLANS */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-cyan-400" />
                    Corporate Client Accounts & Monetization Tiers
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Assign and manage client billing models: $2,000/mo flat retainer vs basis point (bps) profit split.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/80 text-slate-400 font-semibold border-b border-slate-700 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Client Company & Email</th>
                      <th className="px-4 py-3">User Role</th>
                      <th className="px-4 py-3">Current Monetization Model</th>
                      <th className="px-4 py-3">Profit Split Cut (bps)</th>
                      <th className="px-4 py-3">Account Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {adminUsers.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-800/30 transition">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-white">{u.companyName || u.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                              u.role === 'admin'
                                ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.pricingPlan}
                            onChange={(e) =>
                              handleUpdateUserPlan(
                                u._id,
                                e.target.value as 'fixed_retainer' | 'basis_point_split',
                                u.basisPointSplitRate
                              )
                            }
                            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-cyan-300 font-medium focus:outline-none"
                          >
                            <option value="fixed_retainer">$2,000/mo Flat Retainer</option>
                            <option value="basis_point_split">Basis Point Profit Split</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-mono">
                            <span className="text-emerald-400 font-bold">{u.basisPointSplitRate}%</span>
                            <span className="text-slate-500 text-[11px]">of savings</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            Active
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-xs text-slate-500 font-mono">Enforced</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 3: PROVISION NEW CORRIDOR MODAL/FORM */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                <div>
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    <PlusCircle className="h-4 w-4 text-emerald-400" />
                    Provision New Currency Corridor
                  </h3>
                  <p className="text-xs text-slate-400">
                    Instantly deploy multi-rail quotes and domestic clearing for a new global currency pair.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateNewCorridor} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end text-xs">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Source Currency (3 Letters)</label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    value={newCorridorSource}
                    onChange={(e) => setNewCorridorSource(e.target.value.toUpperCase())}
                    placeholder="USD"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono uppercase focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1">Target Currency (3 Letters)</label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    value={newCorridorTarget}
                    onChange={(e) => setNewCorridorTarget(e.target.value.toUpperCase())}
                    placeholder="CAD"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono uppercase focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1">Base Mid-Market Rate</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newCorridorMid}
                    onChange={(e) => setNewCorridorMid(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 font-semibold text-slate-950 text-xs transition shadow-lg shadow-emerald-500/20"
                  >
                    Provision Corridor Rails
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* AUTHENTICATION & LOGIN MODAL */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center mb-6">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-emerald-500/10">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-white">
                {authMode === 'login'
                  ? 'Corporate Treasury Login'
                  : authMode === 'register'
                    ? 'Register Treasury Account'
                    : authMode === 'verify-email'
                      ? 'Verify your email'
                      : authMode === 'forgot-password'
                        ? 'Reset your password'
                        : 'Verify your email'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {authMode === 'verify-email'
                  ? 'Enter the 6-digit code we sent to activate your account.'
                  : authMode === 'forgot-password'
                    ? 'We’ll send a one-time verification code to your corporate email.'
                    : authMode === 'reset-password'
                      ? 'Enter the code from your email and choose a new password.'
                      : 'Access locked quotes, audit reports & commercial remittance execution'}
              </p>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}
            {authNotice && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{authNotice}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="e.g. Elena Rostova"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Company / Organization</label>
                    <input
                      type="text"
                      required
                      value={authCompanyName}
                      onChange={(e) => setAuthCompanyName(e.target.value)}
                      placeholder="e.g. Apex Industrial Dynamics"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block font-medium text-slate-300 mb-1">Corporate Email</label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    readOnly={authMode === 'reset-password' || authMode === 'verify-email'}
                    placeholder="name@company.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {(authMode === 'login' || authMode === 'register') && (
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type={showAuthPassword ? 'text' : 'password'}
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-10 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((visible) => !visible)}
                      aria-label={showAuthPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2 text-slate-500 hover:text-slate-300"
                    >
                      {showAuthPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {authMode === 'login' && (
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot-password');
                          setAuthError(null);
                          setAuthNotice(null);
                        }}
                        className="text-xs text-emerald-400 hover:text-emerald-300 transition"
                      >
                        Forgot password?
                      </button>
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={authLoading || isResendingCode || resendCountdown > 0}
                        className="text-xs text-emerald-400 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 transition"
                      >
                        Resend verification code
                      </button>
                    </div>
                  )}
                </div>
              )}

              {(authMode === 'reset-password' || authMode === 'verify-email') && (
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Email verification code</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={authMode === 'verify-email' ? emailVerificationOtp : resetOtp}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        if (authMode === 'verify-email') setEmailVerificationOtp(value);
                        else setResetOtp(value);
                      }}
                      placeholder="6-digit code"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-200 tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    If you don’t see the code, check your Spam, Junk, or Promotions folder.
                  </p>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={authLoading || isResendingCode || resendCountdown > 0}
                    className="mt-2 text-xs font-medium text-emerald-400 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isResendingCode
                      ? 'Sending...'
                      : resendCountdown > 0
                        ? `Resend code in ${resendCountdown}s`
                        : 'Resend code'}
                  </button>
                </div>
              )}

              {authMode === 'reset-password' && (
                <>
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">New password</label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-10 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((visible) => !visible)}
                        aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                        className="absolute right-3 top-2 text-slate-500 hover:text-slate-300"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 font-semibold text-slate-950 text-xs transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign In to Treasury'
                    : authMode === 'register'
                      ? 'Create Account & Send Code'
                      : authMode === 'verify-email'
                        ? 'Verify Email'
                        : authMode === 'forgot-password'
                          ? 'Send verification code'
                          : 'Reset password'}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(
                      authMode === 'login'
                        ? 'register'
                        : authMode === 'register'
                          ? 'login'
                          : 'login'
                    );
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className="text-xs text-slate-400 hover:text-emerald-400 transition"
                >
                  {authMode === 'login'
                    ? "Don't have an enterprise account? Register"
                    : authMode === 'register'
                      ? 'Already registered? Sign in'
                      : 'Back to sign in'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Commercial Supplier Modal */}
      {isAddSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative my-8">
            <button
              onClick={() => {
                setIsAddSupplierModalOpen(false);
                setAddSupplierError(null);
                setAddSupplierSuccess(null);
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-white transition"
              aria-label="Close add supplier modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Add Commercial Supplier</h3>
                <p className="text-xs text-slate-400">
                  Register a global vendor with IBAN/SWIFT settlement rails for multi-rail remittance
                </p>
              </div>
            </div>

            {addSupplierError && (
              <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{addSupplierError}</span>
              </div>
            )}

            {addSupplierSuccess && (
              <div className="mb-5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0" />
                <span>{addSupplierSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateSupplier} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Supplier Company Name *</label>
                  <input
                    type="text"
                    required
                    value={newSupplierName}
                    onChange={(e) => setNewSupplierName(e.target.value)}
                    placeholder="e.g. Bosch Precision Parts GmbH"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={newSupplierEmail}
                    onChange={(e) => setNewSupplierEmail(e.target.value)}
                    placeholder="accounts@supplier.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Country *</label>
                  <select
                    value={newSupplierCountry}
                    onChange={(e) => setNewSupplierCountry(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="DE">Germany (DE)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="IN">India (IN)</option>
                    <option value="JP">Japan (JP)</option>
                    <option value="US">United States (US)</option>
                    <option value="SG">Singapore (SG)</option>
                    <option value="AU">Australia (AU)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="FR">France (FR)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Settlement Currency *</label>
                  <select
                    value={newSupplierCurrency}
                    onChange={(e) => setNewSupplierCurrency(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="EUR">EUR - Euro</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="GBP">GBP - British Pound</option>
                    <option value="INR">INR - Indian Rupee</option>
                    <option value="JPY">JPY - Japanese Yen</option>
                    <option value="SGD">SGD - Singapore Dollar</option>
                    <option value="AUD">AUD - Australian Dollar</option>
                    <option value="CAD">CAD - Canadian Dollar</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Business Category</label>
                  <select
                    value={newSupplierCategory}
                    onChange={(e) => setNewSupplierCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Manufacturing & Hardware">Manufacturing & Hardware</option>
                    <option value="Cloud & SaaS Infrastructure">Cloud & SaaS Infrastructure</option>
                    <option value="Logistics & Freight">Logistics & Freight</option>
                    <option value="IT Services & Consulting">IT Services & Consulting</option>
                    <option value="Raw Materials & Commodity">Raw Materials & Commodity</option>
                    <option value="General Commercial">General Commercial</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400 mb-3 tracking-wider">
                  Banking & Clearing Rails
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Beneficiary Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={newSupplierBankName}
                      onChange={(e) => setNewSupplierBankName(e.target.value)}
                      placeholder="e.g. Deutsche Bank AG, London Branch"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">IBAN / Account Number *</label>
                      <input
                        type="text"
                        required
                        value={newSupplierIban}
                        onChange={(e) => setNewSupplierIban(e.target.value)}
                        placeholder="e.g. DE89 3704 0044 0532 0130 00"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">SWIFT BIC / Routing Code *</label>
                      <input
                        type="text"
                        required
                        value={newSupplierSwift}
                        onChange={(e) => setNewSupplierSwift(e.target.value)}
                        placeholder="e.g. DEUTDEDDXXX"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">Preferred Routing Strategy</label>
                <select
                  value={newSupplierStrategy}
                  onChange={(e) => setNewSupplierStrategy(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="LOWEST_COST">Lowest Cost (Aggressive Spread Optimization)</option>
                  <option value="FASTEST_DELIVERY">Fastest Delivery (Real-time Instant Clearing)</option>
                  <option value="MAX_RELIABILITY">Maximum Reliability (Tier-1 Bank & Low Reject Rate)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddSupplierModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingSupplier}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 font-semibold text-slate-950 transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isCreatingSupplier ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      Save & Select Supplier
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PricingOnboardingOverlay
        open={isPricingOverlayOpen}
        isFirstTimeOnboarding={isFirstTimeOnboarding}
        currentPlan={planEntitlements.plan}
        userName={currentUser?.name}
        onClose={() => {
          setIsPricingOverlayOpen(false);
          setIsFirstTimeOnboarding(false);
        }}
        onPlanActivated={({ selectedPlan, entitlements, pricingOnboardingCompleted, message }) => {
          setPlanEntitlements(entitlements);
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  selectedPlan,
                  pricingOnboardingCompleted,
                  entitlements,
                }
              : prev
          );
          setIsPricingOverlayOpen(false);
          setIsFirstTimeOnboarding(false);
          setPlanBanner({ text: message, isError: false });
          void refreshWorkspaceData();
        }}
        onCheckoutCancelledOrFailed={({ message, isError }) => {
          setIsPricingOverlayOpen(false);
          setIsFirstTimeOnboarding(false);
          setCurrentUser((prev) =>
            prev ? { ...prev, pricingOnboardingCompleted: true } : prev
          );
          setPlanBanner({ text: message, isError });
        }}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <p>Cross-Border FX Spread & Remittance Router • Enterprise Treasury Architecture</p>
      </footer>
    </div>
  );
}
