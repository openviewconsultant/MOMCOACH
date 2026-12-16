import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { BlogPost } from '@/lib/types';
import ShareButtons from '@/components/blog/ShareButtons';
import LeadForm from '@/components/ui/LeadForm';
import ServiceBookingButton from '@/components/ui/ServiceBookingButton';
import PostContent, { inlineLinks } from '@/components/blog/PostContent';
import { PostGrid } from '@/components/blog/BlogList';
import { buildMetadata, SITE_URL } from '@/lib/seo';
import { categoryByName, formatDate, lastModified, parseContent } from '@/lib/blog';
import { JsonLd, absoluteUrl, breadcrumbJsonLd, organization, person, CERTIFICATIONS } from '@/lib/jsonld';
import '../blog.css';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: post } = await supabase
    .from('blog_posts')
    .select('title, excerpt, cover_image_url')
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (!post) {
    return buildMetadata({
      title: 'Artículo no encontrado | The Mom Coach',
      description: 'Este artículo ya no está disponible. Explora el resto del blog de The Mom Coach.',
      path: `/blog/${slug}`,
    });
  }

  return buildMetadata({
    title: `${post.title} | The Mom Coach`,
    description: post.excerpt,
    path: `/blog/${slug}`,
    image: post.cover_image_url || undefined,
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (!data) {
    notFound();
  }

  const post = data as BlogPost;
  const category = categoryByName(post.category);
  const { blocks, sources } = parseContent(post.content);
  const headings = blocks.filter((b): b is Extract<typeof b, { type: 'h2' | 'h3' }> => b.type === 'h2' || b.type === 'h3');
  const modified = lastModified(post);

  const { data: related } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('is_published', true)
    .eq('category', post.category)
    .neq('id', post.id)
    .order('published_at', { ascending: false })
    .limit(3);

  return (
    <div style={{ paddingTop: '120px', paddingBottom: '80px', backgroundColor: 'var(--color-cream)', minHeight: '100vh' }}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          image: absoluteUrl(post.cover_image_url || '/sobre-mi-foto.jpg'),
          datePublished: post.published_at,
          dateModified: modified,
          author: person,
          publisher: organization,
          mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: category.name, path: `/blog/categoria/${category.slug}` },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <div style={{ padding: '0 5%' }}>

        <Link href="/blog" className="font-inter" style={{ color: 'var(--color-blue-gray)', fontSize: '0.9rem', display: 'inline-block', marginBottom: '24px' }}>
          ← Volver al blog
        </Link>

        <article className="blog-post-article">
          <div className="blog-card-top" style={{ marginBottom: '20px' }}>
            <Link href={`/blog/categoria/${category.slug}`} className="blog-card-category font-inter">{post.category}</Link>
            <span className="blog-card-readtime font-inter">⏱️ {post.read_minutes} min de lectura</span>
          </div>

          <h1 className="font-fraunces" style={{ fontSize: 'clamp(1.7rem, 5.5vw, 2.4rem)', color: 'var(--color-blue-gray)', marginBottom: '16px', lineHeight: 1.25 }}>
            {post.title}
          </h1>

          <div className="blog-byline font-inter">
            <img src="/sobre-mi-foto.webp" alt="Denisse, autora del artículo" width={56} height={56} />
            <div>
              <p>Por <Link href="/sobre-mi">Denisse</Link></p>
              <p className="blog-byline-meta">{CERTIFICATIONS.map((c) => c.title).join(' · ')}</p>
              <p className="blog-byline-meta">
                Publicado el <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
                {' · '}Actualizado el <time dateTime={modified}>{formatDate(modified)}</time>
              </p>
            </div>
          </div>

          {post.cover_image_url && (
            <Image
              src={post.cover_image_url}
              alt={`Portada del artículo: ${post.title}`}
              width={1440}
              height={960}
              sizes="(max-width: 800px) 90vw, 720px"
              priority
              style={{ width: '100%', height: 'auto', borderRadius: '20px', marginBottom: '36px', display: 'block' }}
            />
          )}

          {headings.length > 1 && (
            <nav className="blog-toc font-inter" aria-label="Tabla de contenido">
              <p>En este artículo</p>
              <ul>
                {headings.map((h) => (
                  <li key={h.id} className={h.type === 'h3' ? 'blog-toc-sub' : undefined}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="blog-post-content">
            <PostContent blocks={blocks} />

            {sources.length > 0 && (
              <>
                <h2 id="fuentes" className="font-fraunces">Fuentes</h2>
                <ul className="font-inter">
                  {sources.map((source, i) => <li key={i}>{inlineLinks(source)}</li>)}
                </ul>
              </>
            )}
          </div>

          <ShareButtons url={`${SITE_URL}/blog/${post.slug}`} title={post.title} />

          <aside className="blog-cta font-inter">
            <p>{category.cta.text}</p>
            {category.cta.href ? (
              <Link href={category.cta.href} className="btn btn-primary btn-md">{category.cta.label}</Link>
            ) : (
              <ServiceBookingButton title="Llamada de descubrimiento" buttonText={category.cta.label} variant="primary" />
            )}
          </aside>
        </article>

        <LeadForm />

        {related && related.length > 0 && (
          <section className="blog-related">
            <h2 className="font-fraunces">Artículos relacionados</h2>
            <PostGrid posts={related as BlogPost[]} />
          </section>
        )}

      </div>
    </div>
  );
}
