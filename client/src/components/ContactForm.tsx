'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2, Copy, Check } from 'lucide-react';
import { trackGA4EventOnce } from '@/lib/analytics';

export function ContactForm() {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Enterprise Treasury Workspace');
  const [corridors, setCorridors] = useState('');
  const [message, setMessage] = useState('');
  const [submittedSummary, setSubmittedSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const formStartedRef = useRef(false);

  const handleFormStart = () => {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackGA4EventOnce('form_start', 'ga4_contact_form_start_session');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const summary = [
      `Topic: ${topic}`,
      `Name: ${name.trim()}`,
      `Company: ${company.trim() || 'Not specified'}`,
      `Work Email: ${email.trim()}`,
      `Primary Corridors: ${corridors.trim() || 'Not specified'}`,
      `Details:\n${message.trim()}`,
    ].join('\n');

    setSubmittedSummary(summary);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!submittedSummary) return;
    try {
      await navigator.clipboard.writeText(submittedSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"
      onFocusCapture={handleFormStart}
    >
      <h2 className="text-lg font-semibold text-white mb-1">Prepare a Business or Technical Inquiry</h2>
      <p className="text-xs sm:text-sm text-slate-400 mb-6">
        Complete the fields below to format a structured treasury or integration brief.
      </p>

      {submittedSummary && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-950/50 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Inquiry Brief Formatted
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Brief'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-lg bg-slate-950 p-3 text-xs font-mono text-slate-300 border border-slate-800">
            {submittedSummary}
          </pre>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name *
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Work Email *
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="contact-company" className="block text-xs font-medium text-slate-300 mb-1.5">
              Company / Organization
            </label>
            <input
              id="contact-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Organization name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="contact-topic" className="block text-xs font-medium text-slate-300 mb-1.5">
              Inquiry Topic
            </label>
            <select
              id="contact-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="Enterprise Treasury Workspace">Enterprise Treasury Workspace</option>
              <option value="Payout API / Banking Rail Integration">Payout API / Banking Rail Integration</option>
              <option value="Commercial Retainer vs Profit-Split Model">Commercial Retainer vs Profit-Split Model</option>
              <option value="Technical & Security Architecture">Technical &amp; Security Architecture</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="contact-corridors" className="block text-xs font-medium text-slate-300 mb-1.5">
            Primary Currency Corridors (Optional)
          </label>
          <input
            id="contact-corridors"
            type="text"
            value={corridors}
            onChange={(e) => setCorridors(e.target.value)}
            placeholder="e.g., USD-EUR, USD-INR, USD-GBP"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-xs font-medium text-slate-300 mb-1.5">
            Project Scope or Questions *
          </label>
          <textarea
            id="contact-message"
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your supplier payment workflow, corridor requirements, or API questions..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
        >
          Format Inquiry Brief
        </button>
      </form>
    </div>
  );
}
