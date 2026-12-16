import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE } from '@/lib/seo';

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // "<" se escapa para que un texto de la base de datos no pueda cerrar el script.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const PERSON_ID = `${SITE_URL}/#denisse`;
const SAME_AS = ['https://instagram.com/themom.coach', 'https://youtube.com/@DenisseTheMomCoach'];

export const CERTIFICATIONS = [
  { title: 'Consultora de Sueño Infantil Certificada', org: 'Academia Consultoría de Sueño (ACS)' },
  { title: 'Coach en Hábitos de Alimentación', org: 'Institute for Integrative Nutrition (IIN)' },
  { title: 'Educadora de Padres en Disciplina Positiva', org: 'Positive Discipline Association (PDA)' },
];

export const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Denisse',
  jobTitle: 'Coach de sueño infantil y alimentación',
  url: `${SITE_URL}/sobre-mi`,
  image: absoluteUrl('/sobre-mi-foto.jpg'),
  worksFor: { '@id': ORGANIZATION_ID },
  sameAs: SAME_AS,
  hasCredential: CERTIFICATIONS.map((c) => ({
    '@type': 'EducationalOccupationalCredential',
    name: c.title,
    recognizedBy: { '@type': 'Organization', name: c.org },
  })),
};

export const organization = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: absoluteUrl('/logo-white-bg.png'),
  image: absoluteUrl(DEFAULT_OG_IMAGE),
  founder: { '@id': PERSON_ID },
  sameAs: SAME_AS,
};

interface ProductInput {
  name: string;
  price: number;
  description?: string | null;
  image?: string | null;
  path: string;
}

export function productJsonLd({ name, price, description, image, path }: ProductInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description: description || name,
    image: image ? absoluteUrl(image) : undefined,
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: absoluteUrl(path),
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
