import type { BlogPost } from '@/lib/types';

const U = '/wp-content/uploads';

interface Photo {
  src: string;
  alt: string;
}

// Fotos propias del sitio. En Sueño solo se usan bebés despiertos o en su cuna,
// para no ilustrar consejos de sueño seguro con una postura que no lo es.
const PHOTOS: Record<string, Photo> = {
  cuna: { src: '/sobre-mi-foto.webp', alt: 'Denisse junto a una cuna donde un bebé está acostado boca arriba' },
  sentada: { src: `${U}/2021/03/DSC08615-scaled-e1705349424305-600x600.jpg`, alt: 'Bebé sentada y sonriente' },
  despierta: { src: `${U}/2024/01/DSC08734-scaled-e1705350733440-600x600.jpg`, alt: 'Bebé despierta sobre una manta tejida' },
  toalla: { src: `${U}/2024/01/DSC00073-scaled-e1705350168224-600x600.jpg`, alt: 'Bebé sonriendo envuelta en una toalla' },
  comiendo: { src: `${U}/2024/01/Bebe-comiendo-feliz-2-600x600.jpg`, alt: 'Bebé comiendo feliz en su silla' },
  fruta: { src: `${U}/2024/01/infant-baby-eating-finger-food-2023-11-27-04-54-34-utc-scaled-e1705513415708-600x600.jpg`, alt: 'Bebé comiendo fruta con las manos' },
  sandia: { src: `${U}/2024/01/a-child-eats-watermelon-selective-focus-2023-11-27-05-16-02-utc-1-scaled-e1705609886316-600x600.jpg`, alt: 'Niña comiendo sandía al aire libre' },
  lactancia: { src: `${U}/2024/01/breast-feeding-baby-2023-11-27-05-28-00-utc-600x600.jpg`, alt: 'Mamá amamantando a su bebé' },
  gafas: { src: `${U}/2024/01/nathan-dumlao-ns1xhGumyH8-unsplash_edited.webp`, alt: 'Niña con gafas sonriendo' },
  familia: { src: '/hero-secondary.jpg', alt: 'Mamá abrazando a sus dos hijos' },
};

const BY_CATEGORY: Record<string, string[]> = {
  'Sueño': ['sentada', 'despierta', 'toalla', 'cuna'],
  'Alimentación': ['comiendo', 'fruta', 'sandia'],
  'Crianza': ['familia', 'sentada', 'toalla'],
};

// Artículos ya publicados: cada uno con fotos que no usa ningún otro.
// [portada, imagen intermedia (opcional)]
const BY_SLUG: Record<string, [string, string?]> = {
  'cuantas-horas-debe-dormir-un-bebe': ['sentada', 'lactancia'],
  'regresion-de-sueno-4-meses': ['despierta'],
  'importancia-del-sueno-en-bebes': ['cuna'],
  'dejar-llorar-al-bebe-mitos-entrenamiento-sueno': ['toalla'],
  'como-sostener-la-calma-en-la-crianza': ['familia'],
  'tus-hijos-no-necesitan-mas-juguetes': ['gafas'],
  'mi-hijo-no-quiere-comer-verduras-picky-eaters': ['sandia', 'fruta'],
};

/** Portada e imagen intermedia del artículo. La portada subida en el panel manda. */
export function postImages(post: Pick<BlogPost, 'slug' | 'category' | 'cover_image_url' | 'title'>) {
  const pool = BY_CATEGORY[post.category] ?? BY_CATEGORY.Crianza;
  const start = [...post.slug].reduce((sum, c) => sum + c.charCodeAt(0), 0) % pool.length;
  const [first, second]: [string, string?] = BY_SLUG[post.slug] ?? [pool[start], pool[(start + 1) % pool.length]];
  const cover = post.cover_image_url
    ? { src: post.cover_image_url, alt: `Portada del artículo: ${post.title}` }
    : PHOTOS[first];
  return { cover, inline: second ? PHOTOS[second] : undefined };
}
