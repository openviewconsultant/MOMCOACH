import React from 'react';
import type { Block } from '@/lib/blog';

/** Convierte [texto](url) y direcciones sueltas en enlaces (solo http(s) o rutas internas). */
export function inlineLinks(text: string): React.ReactNode[] {
  const pattern = /\[([^\]]+)\]\(((?:https?:\/\/|\/(?!\/))[^\s)]+)\)|(https?:\/\/[^\s)]+[^\s).,;])/g;
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    out.push(text.slice(last, m.index));
    const href = m[2] ?? m[3];
    out.push(<a key={m.index} href={href}>{m[1] ?? m[3]}</a>);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'h2':
      return <h2 id={block.id} className="font-fraunces">{block.text}</h2>;
    case 'h3':
      return <h3 id={block.id} className="font-fraunces">{block.text}</h3>;
    case 'ul':
      return (
        <ul className="font-inter">
          {block.items.map((item, j) => <li key={j}>{inlineLinks(item)}</li>)}
        </ul>
      );
    case 'img':
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={block.src} alt={block.alt || 'Imagen que acompaña el artículo'} loading="lazy" />;
    default:
      return <p className="font-inter">{inlineLinks(block.text)}</p>;
  }
}

/**
 * Cuerpo del artículo: intercala una foto antes del segundo subtítulo principal
 * y destaca la sección "Cuándo consultar".
 */
export default function PostContent({ blocks, photo }: { blocks: Block[]; photo?: { src: string; alt: string } }) {
  const sections: Block[][] = [[]];
  for (const block of blocks) {
    if (block.type === 'h2') sections.push([]);
    sections[sections.length - 1].push(block);
  }

  return sections.map((section, s) => {
    const first = section[0];
    const alert = first?.type === 'h2' && /^cu[aá]ndo consultar/i.test(first.text);
    return (
      <React.Fragment key={s}>
        {s === 2 && photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.src} alt={photo.alt} loading="lazy" className="blog-photo" />
        )}
        <section className={alert ? 'blog-alert' : undefined}>
          {section.map((block, i) => <BlockView key={i} block={block} />)}
        </section>
      </React.Fragment>
    );
  });
}
