'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HandoffPage() {
  const router = useRouter();
  const [message, setMessage] = useState('Completing secure sign-in...');

  useEffect(() => {
    const fragment = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
    const code = new URLSearchParams(fragment).get('code');
    window.history.replaceState(null, '', window.location.pathname);
    if (!code) {
      setMessage('This checkout handoff is missing or invalid.');
      return;
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'https://api.crossborderfx.cv/api';
    void fetch(`${apiBase}/auth/checkout-handoff/exchange`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ code }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Unable to complete checkout sign-in.');
        if (result.returnTo !== '/pricing') throw new Error('Invalid checkout destination.');
        router.push('/pricing');
      })
      .catch((error) => setMessage(error instanceof Error ? error.message : 'Unable to complete checkout sign-in.'));
  }, [router]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">Cross-Border FX</h1>
        <p className="mt-4 text-sm text-slate-300" role="status">{message}</p>
      </div>
    </main>
  );
}
