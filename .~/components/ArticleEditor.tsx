'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../lib/supabase/client';

type Article = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  published: boolean;
};

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'untitled'
  );
}

export default function ArticleEditor({ article }: { article?: Article }) {
  const supabase = createClient();
  const [title, setTitle] = useState(article?.title || '');
  const [tags, setTags] = useState((article?.tags || []).join(', '));
  const [body, setBody] = useState(article?.body || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  // Lock the background from scrolling while the writing view covers the
  // screen, so the blurred page underneath doesn't drift.
  useEffect(() => {
    document.body.style.overflow = focusMode ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [focusMode]);

  async function handleSave(publishNow: boolean) {
    setError('');
    if (!title.trim() && !body.trim()) {
      setError('Add a title or some text before saving.');
      return;
    }
    setSaving(true);

    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      setError('Your session expired — please sign in again.');
      setSaving(false);
      return;
    }

    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    const excerpt = body.trim().slice(0, 160);

    if (article) {
      const { error: err } = await supabase
        .from('articles')
        .update({
          title: title.trim() || 'untitled',
          body,
          excerpt,
          tags: tagList,
          published: publishNow,
          updated_at: new Date().toISOString()
        })
        .eq('id', article.id);

      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
    } else {
      let slug = slugify(title || 'untitled');
      const { data: existing } = await supabase.from('articles').select('id').eq('slug', slug);
      if (existing && existing.length > 0) slug = `${slug}-${Date.now().toString(36)}`;

      const { error: err } = await supabase.from('articles').insert({
        title: title.trim() || 'untitled',
        slug,
        body,
        excerpt,
        tags: tagList,
        published: publishNow,
        author_id: user.id
      });

      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <div className="shell">
      <div className="site-title" style={{ marginBottom: 20 }}>
        {article ? 'edit entry' : 'new entry'}
      </div>

      <span className="field-label" style={{ marginTop: 0 }}>
        title
      </span>
      <input
        className="input-title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="untitled"
      />

      <span className="field-label">tags (comma separated)</span>
      <input
        className="input-tags"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder="e.g. finance, notes"
      />

      <span className="field-label">body</span>
      <div className="body-field">
        {focusMode && <div className="focus-backdrop" onClick={() => bodyRef.current?.blur()} />}
        <textarea
          ref={bodyRef}
          className={`input-body ${focusMode ? 'input-body-focused' : ''}`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onFocus={() => setFocusMode(true)}
          onBlur={() => setFocusMode(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') bodyRef.current?.blur();
          }}
          placeholder="start writing…"
        />
        {focusMode && (
          <button className="focus-done-btn" onClick={() => bodyRef.current?.blur()}>
            done
          </button>
        )}
      </div>

      {error && <div className="error-text">{error}</div>}

      <div className="actions">
        <button className="btn" disabled={saving} onClick={() => handleSave(true)}>
          {saving ? 'saving…' : 'publish'}
        </button>
        <button className="btn ghost" disabled={saving} onClick={() => handleSave(false)}>
          save as draft
        </button>
        <button className="btn ghost" onClick={() => router.push('/dashboard')}>
          cancel
        </button>
      </div>
    </div>
  );
}
