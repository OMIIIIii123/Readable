import { notFound } from 'next/navigation';
import { getServiceClient } from '../../../../lib/supabase';
import ArticleEditor from '../../../../components/ArticleEditor';

export default async function EditArticlePage({ params }: { params: { id: string } }) {
  const supabase = getServiceClient();
  const { data: article } = await supabase.from('articles').select('*').eq('id', params.id).single();

  if (!article) return notFound();

  return <ArticleEditor article={article} />;
}
