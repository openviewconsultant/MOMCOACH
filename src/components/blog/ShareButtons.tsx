'use client';

import { useState } from 'react';
import { track } from '@vercel/analytics';

export default function ShareButtons({ url, title }: { url: string; title: string }) {
  const [message, setMessage] = useState('');
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);

  // api.whatsapp.com (y no wa.me) para no contarlo como clic de contacto.
  const links = [
    { name: 'WhatsApp', href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} ${url}`)}` },
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: 'X', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { name: 'Correo', href: `mailto:?subject=${t}&body=${u}` },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('¡Enlace copiado!');
      track('article_share', { network: 'copy' });
    } catch {
      setMessage('No se pudo copiar. Copia la dirección desde tu navegador.');
    }
  }

  // Instagram no permite compartir un enlace desde la web. En el celular se abre
  // el menú del sistema (que incluye Instagram); en computador se copia el
  // enlace y se abre Instagram para pegarlo.
  function shareInstagram() {
    track('article_share', { network: 'Instagram' });
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      navigator.share({ title, url }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(url).then(
      () => setMessage('Enlace copiado. Pégalo en tu historia o mensaje de Instagram.'),
      () => setMessage('No se pudo copiar. Copia la dirección desde tu navegador.'),
    );
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  }

  // En el celular abre el menú del sistema (Instagram, Telegram, etc.).
  async function moreOptions() {
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ title, url });
      track('article_share', { network: 'native' });
    } catch {
      // La persona cerró el menú sin compartir.
    }
  }

  return (
    <div className="blog-share font-inter" role="group" aria-label="Compartir este artículo">
      <p>Comparte este artículo</p>
      <div>
        {links.map((link) => (
          <a
            key={link.name}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('article_share', { network: link.name })}
          >
            {link.name}
          </a>
        ))}
        <button type="button" onClick={shareInstagram}>Instagram</button>
        <button type="button" onClick={copyLink}>Copiar enlace</button>
        <button type="button" onClick={moreOptions}>Más opciones</button>
      </div>
      <p role="status">{message}</p>
    </div>
  );
}
