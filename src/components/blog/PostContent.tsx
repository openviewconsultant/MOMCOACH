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

export default function PostContent({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, i) => {
    switch (block.type) {
      case 'h2':
        return <h2 key={i} id={block.id} className="font-fraunces">{block.text}</h2>;
      case 'h3':
        return <h3 key={i} id={block.id} className="font-fraunces">{block.text}</h3>;
      case 'ul':
        return (
          <ul key={i} className="font-inter">
            {block.items.map((item, j) => <li key={j}>{inlineLinks(item)}</li>)}
          </ul>
        );
      case 'img':
        // eslint-disable-next-line @next/next/no-img-element
        return <img key={i} src={block.src} alt={block.alt || 'Imagen que acompaña el artículo'} loading="lazy" />;
      default:
        return <p key={i} className="font-inter">{inlineLinks(block.text)}</p>;
    }
  });
}
