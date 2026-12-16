import Link from 'next/link';
import Image from 'next/image';
import { postImages } from '@/lib/blog-images';
import Reveal from '@/components/ui/Reveal';
import { BLOG_CATEGORIES, formatDate } from '@/lib/blog';
import type { BlogPost } from '@/lib/types';

export function CategoryNav({ current }: { current?: string }) {
  return (
    <nav aria-label="Categorías del blog" className="blog-categories font-inter">
      <Link href="/blog" aria-current={current ? undefined : 'page'}>Todos</Link>
      {BLOG_CATEGORIES.map((c) => (
        <Link key={c.slug} href={`/blog/categoria/${c.slug}`} aria-current={current === c.slug ? 'page' : undefined}>
          {c.name}
        </Link>
      ))}
    </nav>
  );
}

export function PostGrid({ posts }: { posts: BlogPost[] }) {
  if (posts.length === 0) {
    return <div className="blog-empty-state font-inter">Muy pronto encontrarás aquí artículos y consejos.</div>;
  }

  return (
    <div className="blog-grid">
      {posts.map((post, idx) => (
        <Reveal key={post.id} as="div" delay={idx * 60}>
          <Link href={`/blog/${post.slug}`} className="blog-card" style={{ display: 'flex', height: '100%' }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%' }}>
              <div>
                <Image
                  src={postImages(post).cover.src}
                  alt={postImages(post).cover.alt}
                  width={640}
                  height={400}
                  sizes="(max-width: 700px) 92vw, 400px"
                  className="blog-card-image"
                />
                <div className="blog-card-top">
                  <span className="blog-card-category font-inter">{post.category}</span>
                  <span className="blog-card-date font-inter">{formatDate(post.published_at)}</span>
                </div>
                <h2 className="font-fraunces blog-card-title">{post.title}</h2>
                <p className="font-inter blog-card-excerpt">{post.excerpt}</p>
              </div>
              <div className="blog-card-footer">
                <span className="blog-card-readtime font-inter">⏱️ {post.read_minutes} min de lectura</span>
                <span className="blog-card-cta font-inter">Leer artículo →</span>
              </div>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}
