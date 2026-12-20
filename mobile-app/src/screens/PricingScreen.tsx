import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { fetchSubscriptionStatus } from '../lib/api';
import { Colors, Radius, Spacing } from '../constants/theme';

const plans = [
  { id: 'starter', name: 'Starter', price: '$0', standard: null, detail: 'Free', cta: 'Start free' },
  { id: 'growth', name: 'Growth', price: '$19', standard: '$29', detail: '34% launch discount', cta: 'Choose Growth', recommended: true },
  { id: 'business', name: 'Business', price: '$49', standard: '$79', detail: '38% launch discount', cta: 'Choose Business' },
  { id: 'enterprise', name: 'Enterprise', price: 'Custom', standard: null, detail: 'Contact sales', cta: 'Contact sales' },
];

export default function PricingScreen({ onPlanSelected, onRequireLogin }: { onPlanSelected: () => void; onRequireLogin: () => void }) {
  const { isAuthenticated, refresh } = useAuth();
  const [checkingPlan, setCheckingPlan] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [subscription, setSubscription] = useState<any>(null);
  const submitting = useRef(false);
  const awaitingCheckout = useRef(false);
  const checkoutUrl = process.env.EXPO_PUBLIC_CHECKOUT_URL ?? 'https://crossborderfx.cv/pricing';

  const refreshCheckoutStatus = async () => {
    try {
      const status = await fetchSubscriptionStatus();
      setSubscription(status);
      if (status?.status === 'active') {
        awaitingCheckout.current = false;
        setCheckoutMessage('Subscription verified. Status and entitlements refreshed.');
        await refresh();
      }
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to refresh subscription status.');
    }
  };

  useEffect(() => {
    void refreshCheckoutStatus();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && awaitingCheckout.current) void refreshCheckoutStatus();
    });
    return () => subscription.remove();
  }, []);

  const selectPlan = async (planId: string) => {
    setError('');
    setCheckoutMessage('');
    if (planId === 'enterprise') {
      setError('Enterprise sales contact is available from the web contact page.');
      return;
    }
    if (!isAuthenticated) {
      onRequireLogin();
      return;
    }
    if (planId === 'starter') {
      onPlanSelected();
      return;
    }
    if (submitting.current) return;

    submitting.current = true;
    setCheckingPlan(planId);
    try {
      awaitingCheckout.current = true;
      setSubscription(null);
      setCheckoutMessage(`Checkout for ${planId === 'growth' ? 'Growth' : 'Business'} opened securely in the browser. Complete, cancel, or retry; if the payment fails or is cancelled, choose the plan again. Return to the app to refresh status.`);
      await Linking.openURL(checkoutUrl);
    } catch (selectError) {
      setError(selectError instanceof Error ? selectError.message : 'Unable to start checkout.');
    } finally {
      submitting.current = false;
      setCheckingPlan(null);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Plans & pricing</Text>
      <Text style={styles.subtitle}>Monthly launch pricing in USD. Annual billing is not configured.</Text>
      {subscription && (
        <View style={styles.statusCard}>
          <Text style={styles.statusText}>Subscription: {subscription.status || 'unknown'}</Text>
          <Text style={styles.statusText}>Plan: {subscription.planId || 'Not set'} · Monthly billing</Text>
        </View>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!!checkoutMessage && <Text style={styles.checkoutMessage}>{checkoutMessage}</Text>}
      {plans.map((plan) => (
        <View key={plan.id} style={[styles.card, plan.recommended && styles.recommended]}>
          {plan.recommended && <Text style={styles.recommendedLabel}>Recommended</Text>}
          <Text style={styles.planName}>{plan.name}</Text>
          {plan.standard && <Text style={styles.standard}>Standard {plan.standard}/mo</Text>}
          <Text style={styles.price}>{plan.price}{plan.price !== 'Custom' && plan.price !== '$0' ? '/mo' : ''}</Text>
          {plan.price !== 'Custom' && <Text style={styles.interval}>{plan.price === '$0' ? 'Free' : 'USD · monthly billing'}</Text>}
          <Text style={styles.detail}>{plan.detail}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void selectPlan(plan.id)}
            disabled={checkingPlan !== null}
            style={({ pressed }) => [styles.button, plan.recommended && styles.primaryButton, pressed && styles.pressed]}
          >
            {checkingPlan === plan.id ? <ActivityIndicator color={plan.recommended ? Colors.bg : Colors.text} /> : <Text style={[styles.buttonText, plan.recommended && styles.primaryButtonText]}>{plan.cta}</Text>}
          </Pressable>
        </View>
      ))}
      <Text style={styles.note}>Plan-specific feature entitlements and usage limits are not currently configured or enforced. The application capabilities shown elsewhere are not tier-gated.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, gap: 12, paddingBottom: 40 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700' },
  subtitle: { color: Colors.textMuted, lineHeight: 20, marginBottom: 8 },
  error: { color: Colors.rose, lineHeight: 18 },
  checkoutMessage: { color: Colors.emeraldLight, lineHeight: 18 },
  statusCard: { borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 12 },
  statusText: { color: Colors.textMuted, marginTop: 2 },
  card: { borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 18 },
  recommended: { borderColor: Colors.emeraldLight },
  recommendedLabel: { alignSelf: 'flex-start', color: Colors.emeraldLight, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 8 },
  planName: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  standard: { color: Colors.textDim, fontSize: 12, marginTop: 12, textDecorationLine: 'line-through' },
  price: { color: Colors.emeraldLight, fontSize: 30, fontWeight: '800', marginTop: 4 },
  interval: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  detail: { color: Colors.textMuted, marginTop: 4 },
  button: { marginTop: 16, borderWidth: 1, borderColor: Colors.borderLight, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center' },
  primaryButton: { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
  pressed: { opacity: 0.85 },
  buttonText: { color: Colors.text, fontWeight: '700' },
  primaryButtonText: { color: Colors.bg },
  note: { color: Colors.textDim, fontSize: 12, lineHeight: 18, marginTop: 4 },
});
