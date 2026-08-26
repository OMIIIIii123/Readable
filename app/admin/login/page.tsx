'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setSubmitting(true);
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    setSubmitting(false);
    if (res.ok) {
      router.push('/admin');
      router.refresh();
    } else {
      const d = await res.json();
      setError(d.error || 'Login failed.');
    }
  }

  return (
    <div className="shell narrow">
      <div className="site-title" style={{ marginBottom: 24 }}>
        sign in
      </div>
      <form onSubmit={handleSubmit}>
        <span className="field-label" style={{ marginTop: 0 }}>
          password
        </span>
        <input
          className="input-tags"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
        {error && <div className="error-text">{error}</div>}
        <button className="btn" style={{ marginTop: 18 }} type="submit" disabled={submitting}>
          {submitting ? 'checking…' : 'enter'}
        </button>
      </form>
    </div>
  );
}
