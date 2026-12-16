import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { BlogPost } from '@/lib/types';
import { CategoryNav, PostGrid } from '@/components/blog/BlogList';
import { BLOG_CATEGORIES } from '@/lib/blog';
import { buildMetadata } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/lib/jsonld';
import '../../blog.css';

type Props = { params: Promise<{ categoria: string }> };

const findCategory = (slug: string) => BLOG_CATEGORIES.find((c) => c.slug === slug);

export async function generateMetadata({ params }: Props) {
  const category = findCategory((await params).categoria);
  if (!category) return {};
  return buildMetadata({ title: category.title, description: category.description, path: `/blog/categoria/${category.slug}` });
}

export default async function CategoryPage({ params }: Props) {
  const category = findCategory((await params).categoria);
  if (!category) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('is_published', true)
    .eq('category', category.name)
    .order('published_at', { ascending: false });

  return (
    <div style={{ paddingTop: '120px', paddingBottom: '80px', minHeight: '100vh' }}>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: category.name, path: `/blog/categoria/${category.slug}` },
        ])}
      />
      <div style={{ padding: '0 5%' }}>
        <Link href="/blog" className="font-inter" style={{ color: 'var(--color-blue-gray)', fontSize: '0.9rem', display: 'inline-block', marginBottom: '24px' }}>
          ← Volver al blog
        </Link>
        <h1 className="font-fraunces" style={{ textAlign: 'center', fontSize: 'clamp(1.9rem, 7vw, 3rem)', color: 'var(--color-blue-gray)', marginBottom: '16px' }}>
          {category.name}
        </h1>
        <p className="font-inter" style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 32px' }}>{category.description}</p>
        <CategoryNav current={category.slug} />
        <PostGrid posts={(data ?? []) as BlogPost[]} />
      </div>
    </div>
  );
}
