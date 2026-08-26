import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicClient } from '../../../lib/supabase';

export const revalidate = 30;

function wordCount(text: string) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length;
}

export default async function ArticlePage({ params }: { params: { slug: string } }) {
  const supabase = getPublicClient();
  const { data: article } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', params.slug)
    .eq('published', true)
    .single();

  if (!article) return notFound();

  return (
    <div className="shell">
      <Link href="/" className="back">
        back to archive
      </Link>
      <div className="reader-title">{article.title}</div>
      <div className="reader-meta">
        <span>
          {new Date(article.created_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          })}
        </span>
        <span>{wordCount(article.body)} words</span>
      </div>
      <div className="reader-body">{article.body}</div>
      {article.tags && article.tags.length > 0 && (
        <div className="tags-row">
          {article.tags.map((t: string) => (
            <span key={t} className="pill">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
