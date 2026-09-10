'use client';

import { useState } from 'react';
import { createClient } from '../../lib/supabase/client';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleGoogleLogin() {
    setLoading(true);
    const redirectTo = `${window.location.origin}/auth/callback`;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo }
    });
  }

  return (
    <div className="shell narrow">
      <div className="site-title" style={{ marginBottom: 8 }}>
        sign in
      </div>
      <div className="site-sub" style={{ marginBottom: 28 }}>
        write your own entries in the archive
      </div>
      <button className="btn" style={{ width: '100%' }} onClick={handleGoogleLogin} disabled={loading}>
        {loading ? 'redirecting…' : 'continue with Google'}
      </button>
    </div>
  );
}
