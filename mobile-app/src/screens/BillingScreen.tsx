import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { API_BASE_URL } from '../lib/api';
import { storage } from '../lib/storage';
import { Colors, Radius, Spacing } from '../constants/theme';

export default function BillingScreen() {
  const [subscription, setSubscription] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await storage.getToken();
      if (!token) {
        setError('Sign in to view billing.');
        setLoading(false);
        return;
      }
      try {
        const [statusResponse, historyResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/payments/subscription/status`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_BASE_URL}/payments/history`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        if (!statusResponse.ok || !historyResponse.ok) throw new Error('Unable to load billing.');
        setSubscription((await statusResponse.json()).subscription);
        setPayments((await historyResponse.json()).payments || []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load billing.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cancel = async () => {
    const token = await storage.getToken();
    if (!token) return;
    const response = await fetch(`${API_BASE_URL}/payments/subscription/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    if (response.ok) setSubscription((await response.json()).subscription);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Billing & payments</Text>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {loading && <ActivityIndicator color={Colors.emerald} />}
      <View style={styles.card}>
        <Text style={styles.heading}>Current subscription</Text>
        {loading ? null : subscription ? (
          <>
            <Text style={styles.text}>Plan: {subscription.planId}</Text>
            <Text style={styles.text}>Status: {subscription.status}</Text>
            <Text style={styles.text}>Billing interval: {subscription.billingInterval || 'Not set'}</Text>
            <Text style={styles.text}>Renewal date: {subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : 'Not available'}</Text>
            {subscription.status !== 'cancelled' && (
              <Pressable onPress={cancel} style={styles.button}><Text style={styles.buttonText}>Cancel subscription</Text></Pressable>
            )}
          </>
        ) : <Text style={styles.text}>No subscription found.</Text>}
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Payment history</Text>
        {loading ? null : payments.length ? payments.map((payment) => (
          <View key={payment._id} style={styles.paymentRow}>
            <Text style={styles.text}>{payment.providerPaymentId || 'Pending provider ID'}</Text>
            <Text style={styles.text}>Status: {payment.status}</Text>
            <Text style={styles.text}>{payment.amountMinor != null ? `${(payment.amountMinor / 100).toFixed(2)} ${payment.currency || ''}` : 'Amount not available'}</Text>
            <Text style={styles.text}>Invoice: {payment.invoiceUrl ? 'Available' : 'No invoice available'}</Text>
          </View>
        )) : <Text style={styles.text}>No payments recorded.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, gap: 12 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700' },
  error: { color: Colors.rose, marginBottom: 4 },
  card: { borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 18 },
  heading: { color: Colors.text, fontWeight: '700', marginBottom: 10 },
  text: { color: Colors.textMuted, marginTop: 5 },
  button: { marginTop: 14, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.rose, padding: 10, alignItems: 'center' },
  buttonText: { color: Colors.rose, fontWeight: '700' },
  paymentRow: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 8, marginTop: 8 },
});
