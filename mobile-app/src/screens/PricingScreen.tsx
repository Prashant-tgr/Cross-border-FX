import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { completePricingOnboarding, createCheckoutHandoff, fetchSubscriptionStatus } from '../lib/api';
import { Colors, Radius, Spacing } from '../constants/theme';

interface MobilePlan {
  id: 'starter' | 'growth' | 'business' | 'enterprise';
  name: string;
  price: string;
  standard: string | null;
  detail: string;
  cta: string;
  recommended?: boolean;
  features: string[];
}

const plans: MobilePlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: '$0',
    standard: null,
    detail: 'Free',
    cta: 'Choose Starter (Free)',
    features: ['Basic FX dashboard', '3 core corridors', 'Basic spread monitoring', 'Lowest Cost routing', '7-day analytics', '1 account seat', 'No API access'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '$19',
    standard: '$29',
    detail: '34% launch discount',
    cta: 'Choose Growth',
    recommended: true,
    features: ['Advanced FX dashboard', 'Up to 10 corridors', 'Extended spread monitoring', 'All 4 standard strategies', '120-second quote locking', '90-day analytics', 'CSV exports', 'Team seats — Coming soon (up to 3)', 'Limited API — Coming soon'],
  },
  {
    id: 'business',
    name: 'Business',
    price: '$49',
    standard: '$79',
    detail: '38% launch discount',
    cta: 'Choose Business',
    features: ['Full FX dashboard', 'All supported corridors', 'Advanced spread analytics', 'Custom routing rules', '120-second quote locking', '365-day analytics', 'Advanced CSV reporting', 'Team seats — Coming soon (up to 10)', 'Full API & webhooks — Coming soon', 'Priority support'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    standard: null,
    detail: 'Contact sales',
    cta: 'Contact sales',
    features: ['All Business entitlements', 'Custom corridor review', 'Up to 25 team seats — Coming soon', 'Sales-led onboarding', 'API & webhook management — Coming soon'],
  },
];

export default function PricingScreen({ onPlanSelected, onRequireLogin }: { onPlanSelected: () => void; onRequireLogin: () => void }) {
  const { isAuthenticated, refresh } = useAuth();
  const [checkingPlan, setCheckingPlan] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [status, setStatus] = useState<any>(null);
  const [onboardingComplete, setOnboardingComplete] = useState(true);
  const submitting = useRef(false);
  const awaitingCheckout = useRef(false);
  const checkoutBaseUrl = process.env.EXPO_PUBLIC_CHECKOUT_URL ?? 'https://crossborderfx.cv/handoff';

  const refreshCheckoutStatus = async () => {
    try {
      const nextStatus = await fetchSubscriptionStatus();
      setStatus(nextStatus);
      setOnboardingComplete(nextStatus?.onboarding?.completed === true);
      if (nextStatus?.subscription?.status === 'active') {
        awaitingCheckout.current = false;
        setCheckoutMessage('Subscription verified. Status and entitlements refreshed.');
        await refresh();
      }
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to refresh subscription status.');
    }
  };

  useEffect(() => {
    if (isAuthenticated) void refreshCheckoutStatus();
    const subscriptionListener = AppState.addEventListener('change', (state) => {
      if (state === 'active' && awaitingCheckout.current) void refreshCheckoutStatus();
    });
    return () => subscriptionListener.remove();
  }, [isAuthenticated]);

  const finishOnboarding = async (choice: 'starter' | 'skip') => {
    if (submitting.current) return;
    submitting.current = true;
    setCheckingPlan(choice);
    setError('');
    try {
      await completePricingOnboarding(choice);
      setOnboardingComplete(true);
      onPlanSelected();
    } catch (completionError) {
      setError(completionError instanceof Error ? completionError.message : 'Unable to complete pricing onboarding.');
    } finally {
      submitting.current = false;
      setCheckingPlan(null);
    }
  };

  const selectPlan = async (planId: string) => {
    setError('');
    setCheckoutMessage('');
    if (planId === 'enterprise') {
      await Linking.openURL('https://www.crossborderfx.cv/contact');
      return;
    }
    if (!isAuthenticated) {
      onRequireLogin();
      return;
    }
    if (planId === 'starter') {
      await finishOnboarding('starter');
      return;
    }
    if (submitting.current) return;
    submitting.current = true;
    setCheckingPlan(planId);
    try {
      const handoff = await createCheckoutHandoff();
      awaitingCheckout.current = true;
      setCheckoutMessage('Opening secure website checkout...');
      await Linking.openURL(`${checkoutBaseUrl}#code=${encodeURIComponent(handoff.code)}`);
    } catch (selectError) {
      setError(selectError instanceof Error ? selectError.message : 'Unable to start secure checkout.');
    } finally {
      submitting.current = false;
      setCheckingPlan(null);
    }
  };

  const activePlan = status?.entitlements?.plan || status?.subscription?.planId || 'starter';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>WORKSPACE ACCESS</Text>
        <Text style={styles.title}>Plans & pricing</Text>
        <Text style={styles.subtitle}>Monthly launch pricing in USD. Choose a pass for your treasury workflow.</Text>
        {!onboardingComplete && (
          <Pressable accessibilityRole="button" onPress={() => void finishOnboarding('skip')} disabled={submitting.current} style={styles.skipButton}>
            <Text style={styles.skipText}>{checkingPlan === 'skip' ? 'Continuing…' : 'Skip for now'}</Text>
          </Pressable>
        )}
      </View>
      {status && (
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Active plan</Text>
          <Text style={styles.statusPlan}>{activePlan.toUpperCase()}</Text>
        </View>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!!checkoutMessage && <Text style={styles.checkoutMessage}>{checkoutMessage}</Text>}
      {plans.map((plan) => (
        <View key={plan.id} style={[styles.card, plan.recommended ? styles.recommended : plan.id === 'business' ? styles.business : null]}>
          <View style={styles.cardHeader}>
            <Text style={styles.planName}>{plan.name}</Text>
            {plan.recommended ? <Text style={styles.badge}>MOST POPULAR</Text> : null}
          </View>
          {plan.standard && <Text style={styles.standard}>Standard ${plan.standard.replace('$', '')}/mo</Text>}
          <Text style={styles.price}>{plan.price}{plan.price !== 'Custom' && plan.price !== '$0' ? '/mo' : ''}</Text>
          {plan.price !== 'Custom' && <Text style={styles.interval}>{plan.price === '$0' ? 'Free' : 'USD · monthly billing'}</Text>}
          <Text style={styles.detail}>{plan.detail}</Text>
          <View style={styles.divider} />
          {plan.features.map((feature) => (
            <View key={feature} style={styles.featureRow}>
              <Text style={styles.check}>✓</Text>
              <Text style={styles.feature}>{feature}</Text>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => void selectPlan(plan.id)}
            disabled={checkingPlan !== null}
            style={({ pressed }) => [styles.button, plan.recommended ? styles.primaryButton : plan.id === 'business' ? styles.businessButton : null, pressed && styles.pressed]}
          >
            {checkingPlan === plan.id ? <ActivityIndicator color={plan.recommended ? Colors.bg : Colors.text} /> : <Text style={[styles.buttonText, plan.recommended ? styles.primaryButtonText : null]}>{plan.cta}</Text>}
          </Pressable>
        </View>
      ))}
      <Text style={styles.note}>Runtime plan entitlements are enforced by the backend. Team seat provisioning, self-service API keys, and webhook management are coming soon and are not operational.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, gap: 12, paddingBottom: 40 },
  header: { marginBottom: 4 },
  eyebrow: { color: Colors.emeraldLight, fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700', marginTop: 6 },
  subtitle: { color: Colors.textMuted, lineHeight: 20, marginTop: 6 },
  skipButton: { alignSelf: 'flex-start', marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 9 },
  skipText: { color: Colors.textMuted, fontWeight: '700', fontSize: 12 },
  error: { color: Colors.rose, lineHeight: 18 },
  checkoutMessage: { color: Colors.emeraldLight, lineHeight: 18 },
  statusCard: { borderWidth: 1, borderColor: Colors.emeraldBorder, backgroundColor: 'rgba(16,185,129,0.08)', borderRadius: Radius.md, padding: 12 },
  statusLabel: { color: Colors.textMuted, fontSize: 11 },
  statusPlan: { color: Colors.emeraldLight, fontSize: 16, fontWeight: '800', marginTop: 2 },
  card: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(15,23,42,0.82)', borderRadius: 24, padding: 18, overflow: 'hidden' },
  recommended: { borderColor: 'rgba(52,211,153,0.48)', backgroundColor: 'rgba(16,185,129,0.13)' },
  business: { borderColor: 'rgba(6,182,212,0.32)', backgroundColor: 'rgba(6,182,212,0.08)' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  planName: { color: Colors.textMuted, fontSize: 12, fontWeight: '800', letterSpacing: 1.8, textTransform: 'uppercase' },
  badge: { color: Colors.bg, backgroundColor: Colors.emeraldLight, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontSize: 9, fontWeight: '900', overflow: 'hidden' },
  standard: { color: Colors.textDim, fontSize: 12, marginTop: 14, textDecorationLine: 'line-through' },
  price: { color: Colors.text, fontSize: 34, fontWeight: '800', marginTop: 4 },
  interval: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  detail: { color: Colors.textMuted, marginTop: 5, fontSize: 12 },
  divider: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.15)', marginVertical: 14 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 5 },
  check: { color: Colors.emeraldLight, fontSize: 13, lineHeight: 18 },
  feature: { color: Colors.text, flex: 1, fontSize: 12, lineHeight: 18 },
  button: { marginTop: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  primaryButton: { backgroundColor: Colors.emeraldLight, borderColor: Colors.emeraldLight },
  businessButton: { borderColor: 'rgba(6,182,212,0.4)', backgroundColor: 'rgba(6,182,212,0.15)' },
  pressed: { opacity: 0.85 },
  buttonText: { color: Colors.text, fontWeight: '700' },
  primaryButtonText: { color: Colors.bg },
  note: { color: Colors.textDim, fontSize: 12, lineHeight: 18, marginTop: 8 },
});
