'use client';

import { useEffect, useState } from 'react';
import { createClient } from '../lib/supabase/client';
import { getVisitorId } from '../lib/visitor';

const REACTIONS = [
  { emoji: '👍', label: 'like' },
  { emoji: '❤️', label: 'love' },
  { emoji: '💡', label: 'insightful' },
  { emoji: '😢', label: 'moved' },
  { emoji: '👏', label: 'applause' }
];

export default function ArticleEngagement({
  articleId,
  slug,
  title
}: {
  articleId: string;
  slug: string;
  title: string;
}) {
  const supabase = createClient();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [myReaction, setMyReaction] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState('');

  useEffect(() => {
    const visitorId = getVisitorId();
    loadReactions(visitorId);

    // Only counts as a "view" once the reader has stuck around a minute.
    const timer = setTimeout(() => {
      supabase
        .from('article_views')
        .upsert(
          { article_id: articleId, visitor_id: visitorId },
          { onConflict: 'article_id,visitor_id', ignoreDuplicates: true }
        )
        .then();
    }, 60000);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadReactions(visitorId: string) {
    const { data } = await supabase.from('reactions').select('emoji, visitor_id').eq('article_id', articleId);
    const tally: Record<string, number> = {};
    let mine: string | null = null;
    (data || []).forEach((r: any) => {
      tally[r.emoji] = (tally[r.emoji] || 0) + 1;
      if (r.visitor_id === visitorId) mine = r.emoji;
    });
    setCounts(tally);
    setMyReaction(mine);
  }

  async function handleReact(emoji: string) {
    const visitorId = getVisitorId();
    const nextEmoji = myReaction === emoji ? null : emoji;

    setCounts((prev) => {
      const updated = { ...prev };
      if (myReaction) updated[myReaction] = Math.max(0, (updated[myReaction] || 1) - 1);
      if (nextEmoji) updated[nextEmoji] = (updated[nextEmoji] || 0) + 1;
      return updated;
    });
    setMyReaction(nextEmoji);

    if (nextEmoji) {
      await supabase
        .from('reactions')
        .upsert({ article_id: articleId, visitor_id: visitorId, emoji: nextEmoji }, { onConflict: 'article_id,visitor_id' });
    } else {
      await supabase.from('reactions').delete().eq('article_id', articleId).eq('visitor_id', visitorId);
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/articles/${slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // person cancelled the share sheet — not an error
      }
    } else {
      await navigator.clipboard.writeText(url);
      setShareStatus('link copied');
      setTimeout(() => setShareStatus(''), 1800);
    }
  }

  return (
    <div className="engagement">
      <div className="reactions-row">
        {REACTIONS.map((r) => (
          <button
            key={r.emoji}
            className={`reaction-btn ${myReaction === r.emoji ? 'active' : ''}`}
            onClick={() => handleReact(r.emoji)}
            title={r.label}
          >
            <span>{r.emoji}</span>
            {counts[r.emoji] ? <span className="reaction-count">{counts[r.emoji]}</span> : null}
          </button>
        ))}
      </div>
      <button className="btn ghost small" onClick={handleShare}>
        {shareStatus || 'share'}
      </button>
    </div>
  );
}
