'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabase/client';

type Article = {
  id: string;
  title: string;
  updated_at: string;
  published: boolean;
};

export default function DashboardPage() {
  const supabase = createClient();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLabel, setUserLabel] = useState('');
  const router = useRouter();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    setUserLabel(user.user_metadata?.full_name || user.email || '');

    const { data } = await supabase
      .from('articles')
      .select('id, title, updated_at, published')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false });

    setArticles(data || []);
    setLoading(false);
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Delete "${title || 'untitled'}"? This cannot be undone.`)) return;
    await supabase.from('articles').delete().eq('id', id);
    load();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="shell">
      <div className="site-header">
        <div>
          <div className="site-title">dashboard</div>
          <div className="site-sub">{userLabel}</div>
        </div>
        <button className="btn ghost small" onClick={handleLogout}>
          sign out
        </button>
      </div>
      <hr className="rule" />
      <div className="toolbar">
        <Link href="/dashboard/new" className="btn">
          + new entry
        </Link>
        <Link href="/" className="btn ghost" target="_blank">
          view site
        </Link>
      </div>

      {loading ? (
        <div className="empty">loading…</div>
      ) : articles.length === 0 ? (
        <div className="empty">
          <span className="serif">nothing written yet</span>
          start your first entry.
        </div>
      ) : (
        <div className="card-list">
          {articles.map((a) => (
            <div key={a.id} className="card admin-card">
              <div className="tab">{a.published ? 'pub' : 'drf'}</div>
              <div className="card-body">
                <div className="card-title">{a.title || 'untitled'}</div>
                <div className="card-meta">
                  <span>{new Date(a.updated_at).toLocaleDateString()}</span>
                  <span>{a.published ? 'published' : 'draft'}</span>
                </div>
              </div>
              <div className="admin-card-actions">
                <Link href={`/dashboard/edit/${a.id}`} className="btn ghost small">
                  edit
                </Link>
                <button className="btn danger small" onClick={() => handleDelete(a.id, a.title)}>
                  delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
