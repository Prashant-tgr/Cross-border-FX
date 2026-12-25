import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, StyleSheet } from 'react-native';
import { apiJson } from '../lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../constants/theme';

const message = (e: unknown) => (e instanceof Error ? e.message : 'Request failed.');

function Action({ label, onPress, color = '#7c3aed' }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.button, { backgroundColor: color }]}>
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
}

function usePoll(load: () => Promise<void>) {
  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30000);
    return () => clearInterval(timer);
  }, []);
}

export function MyRecords() {
  const [rows, setRows] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const load = async () => {
    try {
      const [t, p] = await Promise.all([apiJson('/transfers?limit=50'), apiJson('/payments/support')]);
      setRows(t.data);
      setTickets(p.tickets);
    } catch {
      // Signed-out or offline: keep what is shown.
    }
  };
  usePoll(load);
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await load();
    } catch (e) {
      Alert.alert('Request failed', message(e));
    }
  };
  return (
    <View style={{ gap: Spacing.sm }}>
      <Text style={s.title}>My transfer records</Text>
      {!rows.length && <Text style={s.muted}>No transfers yet.</Text>}
      {rows.map((r) => (
        <View key={r._id} style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.muted}>{r.referenceNumber}</Text>
            <Text style={{ color: r.status === 'CANCELLED' ? Colors.rose : r.status === 'SETTLED' ? Colors.emerald : Colors.amber, fontSize: FontSize.xs, fontWeight: FontWeight.bold }}>{r.status.replace('_', ' ')}</Text>
          </View>
          <Text style={s.title}>{r.sourceAmount.toLocaleString()} {r.sourceCurrency} → {r.targetCurrency}</Text>
          <Text style={s.muted}>{r.routingDecision?.selectedRailName}</Text>
          <Text style={{ color: Colors.emerald, fontSize: FontSize.sm }}>Saved {r.pricingBreakdown?.savedAmountSourceCurrency} {r.sourceCurrency}</Text>
          <Action label="Report issue" onPress={() => setSubject(`Issue with ${r.referenceNumber}`)} />
          {['INITIATED', 'IN_CLEARING'].includes(r.status) && (
            <Action label="Cancel record" color="#e11d48" onPress={() => Alert.alert('Cancel record?', `${r.referenceNumber} will be removed from your totals.`, [
              { text: 'Keep' },
              { text: 'Cancel record', onPress: () => void run(() => apiJson(`/transfers/${r._id}/cancel`, 'PATCH')) },
            ])} />
          )}
        </View>
      ))}
      <Text style={s.title}>Treasury & Billing Support</Text>
      <TextInput style={s.input} placeholder="Subject" placeholderTextColor={Colors.textDim} value={subject} onChangeText={setSubject} />
      <TextInput style={s.input} placeholder="Describe the problem" placeholderTextColor={Colors.textDim} multiline value={body} onChangeText={setBody} />
      <Action label="Send request" onPress={() => subject.trim() && body.trim() && void run(async () => { await apiJson('/payments/support', 'POST', { subject, message: body }); setSubject(''); setBody(''); })} />
      {tickets.map((t) => (
        <Text key={t._id} style={s.muted}>{t.reference} · {t.subject} · {t.status}{t.adminReply ? `\nReply: ${t.adminReply}` : ''}</Text>
      ))}
    </View>
  );
}

function Ticket({ ticket, onSaved }: { ticket: any; onSaved: () => Promise<void> }) {
  const [reply, setReply] = useState<string>(ticket.adminReply || '');
  const save = async (status: string) => {
    try {
      await apiJson(`/admin/tickets/${ticket._id}`, 'PATCH', { status, adminReply: reply });
      await onSaved();
    } catch (e) {
      Alert.alert('Request failed', message(e));
    }
  };
  return (
    <View style={s.card}>
      <Text style={s.title}>{ticket.subject} · {ticket.status}</Text>
      <Text style={s.muted}>{ticket.userId?.email}: {ticket.message}</Text>
      <TextInput style={s.input} placeholder="Reply to user" placeholderTextColor={Colors.textDim} multiline value={reply} onChangeText={setReply} />
      <Action label="Mark investigating" onPress={() => void save('investigating')} />
      <Action label={ticket.status === 'resolved' ? 'Reopen' : 'Resolve'} color="#059669" onPress={() => void save(ticket.status === 'resolved' ? 'open' : 'resolved')} />
    </View>
  );
}

export function AdminTickets() {
  const [tickets, setTickets] = useState<any[]>([]);
  const load = async () => {
    try {
      setTickets((await apiJson('/admin/tickets')).data);
    } catch {
      // The screen's own error banner covers connection problems.
    }
  };
  usePoll(load);
  return (
    <View style={{ gap: Spacing.sm }}>
      <Text style={s.title}>Support tickets</Text>
      {!tickets.length && <Text style={s.muted}>No tickets.</Text>}
      {tickets.map((t) => <Ticket key={t._id} ticket={t} onSaved={load} />)}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: Radius.xl, padding: Spacing.md, gap: 6 },
  title: { color: Colors.text, fontSize: FontSize.base, fontWeight: FontWeight.semibold },
  muted: { color: Colors.textMuted, fontSize: FontSize.sm },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, color: Colors.text, padding: 10 },
  button: { alignSelf: 'flex-start', borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  buttonText: { color: '#ffffff', fontSize: FontSize.xs, fontWeight: FontWeight.bold },
});
