import Link from 'next/link';
import { createClient } from '../lib/supabase/server';

export const revalidate = 30;

function tabLabel(title: string) {
  const words = (title || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '--';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function readingTime(text: string) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return `${minutes} min read`;
}

export default async function HomePage() {
  const supabase = createClient();
  const { data: articles } = await supabase
    .from('articles')
    .select('id, title, slug, excerpt, tags, updated_at, body, profiles(full_name, email)')
    .eq('published', true)
    .order('updated_at', { ascending: false });

  return (
    <div className="shell">
      <div className="site-header">
        <div>
          <div className="site-title">the archive</div>
          <div className="site-sub">writing, indexed</div>
        </div>
        <Link href="/login" className="btn ghost small">
          write here
        </Link>
      </div>
      <hr className="rule" />

      {!articles || articles.length === 0 ? (
        <div className="empty">
          <span className="serif">the shelf is empty</span>
          check back soon.
        </div>
      ) : (
        <div className="card-list">
          {articles.map((a: any) => {
            const author = a.profiles?.full_name || a.profiles?.email || 'anonymous';
            return (
              <Link key={a.id} href={`/articles/${a.slug}`} className="card">
                <div className="tab">{tabLabel(a.title)}</div>
                <div className="card-body">
                  <div className="card-title">{a.title}</div>
                  <div className="card-excerpt">{a.excerpt}</div>
                  <div className="card-meta">
                    <span>{author}</span>
                    <span>
                      {new Date(a.updated_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                    <span>{readingTime(a.body)}</span>
                    {a.tags && a.tags.length > 0 && <span>{a.tags.join(', ')}</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
