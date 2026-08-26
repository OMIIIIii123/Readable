'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Article = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  published: boolean;
};

export default function ArticleEditor({ article }: { article?: Article }) {
  const [title, setTitle] = useState(article?.title || '');
  const [tags, setTags] = useState((article?.tags || []).join(', '));
  const [body, setBody] = useState(article?.body || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function handleSave(publishNow: boolean) {
    setError('');
    if (!title.trim() && !body.trim()) {
      setError('Add a title or some text before saving.');
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      body,
      excerpt: body.trim().slice(0, 160),
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      published: publishNow
    };
    const url = article ? `/api/articles/${article.id}` : '/api/articles';
    const method = article ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    setSaving(false);
    if (res.ok) {
      router.push('/admin');
      router.refresh();
    } else {
      const d = await res.json();
      setError(d.error || 'Could not save.');
    }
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
      <textarea
        className="input-body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="start writing…"
      />

      {error && <div className="error-text">{error}</div>}

      <div className="actions">
        <button className="btn" disabled={saving} onClick={() => handleSave(true)}>
          {saving ? 'saving…' : 'publish'}
        </button>
        <button className="btn ghost" disabled={saving} onClick={() => handleSave(false)}>
          save as draft
        </button>
        <button className="btn ghost" onClick={() => router.push('/admin')}>
          cancel
        </button>
      </div>
    </div>
  );
}
