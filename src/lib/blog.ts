import type { BlogPost } from '@/lib/types';

export const BLOG_CATEGORIES = [
  {
    slug: 'sueno',
    name: 'Sueño',
    title: 'Artículos de sueño infantil | The Mom Coach',
    description: 'Artículos sobre el sueño de bebés y niños: siestas, noches y hábitos para descansar mejor en familia.',
    cta: { text: 'Conoce los programas de sueño infantil.', label: 'Ver programas de sueño', href: '/sueno' },
  },
  {
    slug: 'alimentacion',
    name: 'Alimentación',
    title: 'Artículos de alimentación infantil | The Mom Coach',
    description: 'Artículos sobre alimentación complementaria, selectividad alimentaria y hábitos saludables en la mesa.',
    cta: { text: 'Conoce los programas de alimentación.', label: 'Ver programas de alimentación', href: '/alimentacion' },
  },
  {
    slug: 'crianza',
    name: 'Crianza',
    title: 'Artículos de crianza respetuosa | The Mom Coach',
    description: 'Artículos sobre crianza, límites con respeto y acompañamiento emocional de tus hijos.',
    cta: { text: 'Conversemos sobre lo que está viviendo tu familia.', label: 'Agendar llamada de descubrimiento', href: null },
  },
] as const;

export function categoryByName(name: string) {
  return BLOG_CATEGORIES.find((c) => c.name === name) ?? BLOG_CATEGORIES[2];
}

export function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' });
}

export function lastModified(post: Pick<BlogPost, 'updated_at' | 'published_at'>) {
  const updated = post.updated_at || post.published_at;
  return new Date(updated) > new Date(post.published_at) ? updated : post.published_at;
}

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h2' | 'h3'; text: string; id: string }
  | { type: 'ul'; items: string[] }
  | { type: 'img'; src: string; alt: string };

function headingId(text: string, used: Set<string>) {
  const base = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'seccion';
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  used.add(id);
  return id;
}

/**
 * Formato de los artículos (texto plano del panel): "## " y "### " para
 * subtítulos, "- " para listas, ![descripción](url) para imágenes, y una
 * sección "## Fuentes" al final con un enlace por línea.
 */
export function parseContent(content: string) {
  const used = new Set<string>(['fuentes']);
  const blocks: Block[] = [];
  const sources: string[] = [];
  let inSources = false;
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join(' ') });
    paragraph = [];
  };

  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    const image = line.match(/^!\[([^\]]*)\]\((\S+)\)$/);
    const item = line.match(/^[-*•]\s+(.+)$/);

    if (heading && /^fuentes:?$/i.test(heading[2])) {
      flush();
      inSources = true;
    } else if (heading) {
      flush();
      inSources = false;
      blocks.push({ type: heading[1].length === 2 ? 'h2' : 'h3', text: heading[2], id: headingId(heading[2], used) });
    } else if (!line) {
      flush();
    } else if (inSources) {
      sources.push(item ? item[1] : line);
    } else if (image) {
      flush();
      blocks.push({ type: 'img', alt: image[1], src: image[2] });
    } else if (item) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.type === 'ul') last.items.push(item[1]);
      else blocks.push({ type: 'ul', items: [item[1]] });
    } else {
      paragraph.push(line);
    }
  }
  flush();

  // Artículos escritos sin marcas (texto corrido): una línea corta y sola, sin
  // punto final, se muestra como subtítulo.
  if (!blocks.some((b) => b.type === 'h2' || b.type === 'h3')) {
    blocks.forEach((block, i) => {
      if (i === 0 || i === blocks.length - 1 || block.type !== 'p') return;
      if (block.text.length > 70 || /[.:;,!"]$/.test(block.text)) return;
      if (/^fuentes$/i.test(block.text)) return;
      const afterHeading = blocks[i - 1].type === 'h2';
      blocks[i] = { type: afterHeading ? 'h3' : 'h2', text: block.text, id: headingId(block.text, used) };
    });
  }

  const start = blocks.findIndex((b) => b.type === 'p' && /^fuentes:?$/i.test(b.text));
  if (start >= 0) {
    for (const block of blocks.splice(start).slice(1)) {
      if (block.type === 'ul') sources.push(...block.items);
      else if (block.type === 'p') sources.push(block.text);
    }
  }

  return {
    blocks,
    sources: sources.map((s) => s.replace(/^(.+?):\s+(https?:\/\/\S+)$/, '[$1]($2)')),
  };
}
