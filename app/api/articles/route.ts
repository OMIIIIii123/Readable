import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '../../../lib/supabase';
import { verifySessionToken } from '../../../lib/auth';

async function requireAuth(req: NextRequest) {
  return verifySessionToken(req.cookies.get('admin_session')?.value);
}

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'untitled'
  );
}

// GET — list every article (draft and published) for the admin dashboard.
export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ articles: data });
}

// POST — create a new article.
export async function POST(req: NextRequest) {
  if (!(await requireAuth(req))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { title, body: content, excerpt, tags, published } = body;

  if (!title?.trim() && !content?.trim()) {
    return NextResponse.json({ error: 'Add a title or some text first.' }, { status: 400 });
  }

  const supabase = getServiceClient();
  let slug = slugify(title || 'untitled');
  const { data: existing } = await supabase.from('articles').select('id').eq('slug', slug);
  if (existing && existing.length > 0) {
    slug = `${slug}-${Date.now().toString(36)}`;
  }

  const { data, error } = await supabase
    .from('articles')
    .insert({
      title: title?.trim() || 'untitled',
      slug,
      body: content || '',
      excerpt: excerpt || (content || '').trim().slice(0, 160),
      tags: tags || [],
      published: !!published
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ article: data });
}
