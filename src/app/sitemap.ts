import type { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';
import { SITE_URL } from '@/lib/seo';
import { BLOG_CATEGORIES, lastModified } from '@/lib/blog';

// Fecha de la última edición real de cada página fija. Actualizar a mano
// cuando cambie su contenido (nunca usar la fecha de la petición).
const staticRoutes = [
  { path: '', lastModified: '2026-12-15' },
  { path: '/sobre-mi', lastModified: '2026-12-15' },
  { path: '/sueno', lastModified: '2026-12-15' },
  { path: '/alimentacion', lastModified: '2026-12-15' },
  { path: '/tienda', lastModified: '2026-12-15' },
  { path: '/blog', lastModified: '2026-12-15' },
  { path: '/contacto', lastModified: '2026-12-15' },
  { path: '/politica-de-privacidad', lastModified: '2026-09-02' },
  { path: '/terminos-y-condiciones', lastModified: '2026-09-02' },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const [{ data: posts }, { data: products }] = await Promise.all([
    supabase.from('blog_posts').select('slug, category, published_at, updated_at').eq('is_published', true),
    supabase.from('products').select('id, updated_at').eq('is_published', true),
  ]);

  const staticEntries = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: route.lastModified,
  }));

  const categoryEntries = BLOG_CATEGORIES.map((category) => {
    const dates = (posts ?? [])
      .filter((p) => p.category === category.name)
      .map((p) => new Date(lastModified(p)).getTime());
    return {
      url: `${SITE_URL}/blog/categoria/${category.slug}`,
      lastModified: dates.length ? new Date(Math.max(...dates)) : '2026-12-15',
    };
  });

  const postEntries = (posts ?? []).map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(lastModified(post)),
  }));

  const productEntries = (products ?? []).map((product) => ({
    url: `${SITE_URL}/tienda/${product.id}`,
    lastModified: new Date(product.updated_at),
  }));

  return [...staticEntries, ...categoryEntries, ...postEntries, ...productEntries];
}
