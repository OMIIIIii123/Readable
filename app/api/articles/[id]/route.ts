import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '../../../../lib/supabase';
import { verifySessionToken } from '../../../../lib/auth';

async function requireAuth(req: NextRequest) {
  return verifySessionToken(req.cookies.get('admin_session')?.value);
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAuth(req))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { title, body: content, excerpt, tags, published } = body;

  if (!title?.trim() && !content?.trim()) {
    return NextResponse.json({ error: 'Add a title or some text first.' }, { status: 400 });
  }

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('articles')
    .update({
      title: title?.trim() || 'untitled',
      body: content || '',
      excerpt: excerpt || (content || '').trim().slice(0, 160),
      tags: tags || [],
      published: !!published,
      updated_at: new Date().toISOString()
    })
    .eq('id', params.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ article: data });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAuth(req))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const supabase = getServiceClient();
  const { error } = await supabase.from('articles').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
