import { notFound } from 'next/navigation';
import { createClient } from '../../../../lib/supabase/server';
import ArticleEditor from '../../../../components/ArticleEditor';

export default async function EditArticlePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: article } = await supabase.from('articles').select('*').eq('id', params.id).single();

  if (!article) return notFound();

  return <ArticleEditor article={article} />;
}
