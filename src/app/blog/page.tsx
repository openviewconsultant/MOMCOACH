import React from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { BlogPost } from '@/lib/types';
import LeadForm from '@/components/ui/LeadForm';
import Reveal from '@/components/ui/Reveal';
import { CategoryNav, PostGrid } from '@/components/blog/BlogList';
import { JsonLd, breadcrumbJsonLd } from '@/lib/jsonld';
import { buildMetadata } from '@/lib/seo';
import './blog.css';

export const metadata = buildMetadata({
  title: 'Blog | The Mom Coach',
  description: 'Artículos, consejos e información basada en evidencia sobre sueño infantil, alimentación y crianza.',
  path: '/blog',
});

export default async function BlogPage() {
  const supabase = await createClient();
  const { data: rawPosts } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('is_published', true)
    .order('published_at', { ascending: false });

  const posts = (rawPosts ?? []) as BlogPost[];

  return (
    <div style={{ paddingTop: '120px', paddingBottom: '80px', backgroundColor: 'transparent', minHeight: '100vh' }}>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Inicio', path: '/' }, { name: 'Blog', path: '/blog' }])} />
      <div style={{ padding: '0 5%' }}>

        <Link href="/" className="font-inter" style={{ color: 'var(--color-blue-gray)', fontSize: '0.9rem', display: 'inline-block', marginBottom: '24px' }}>
          ← Volver al inicio
        </Link>

        {/* Header */}
        <Reveal as="div" style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 64px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-turquoise-strong)' }} className="font-inter">
            Blog & Noticias
          </span>
          <h1 className="font-fraunces" style={{ fontSize: 'clamp(1.9rem, 7vw, 3rem)', color: 'var(--color-blue-gray)', marginTop: '8px', marginBottom: '16px' }}>
            Artículos y Consejos
          </h1>
        </Reveal>

        <CategoryNav />
        <PostGrid posts={posts} />
        <LeadForm />

      </div>
    </div>
  );
}
