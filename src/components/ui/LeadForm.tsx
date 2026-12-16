'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import './lead-form.css';

export default function LeadForm() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus('loading');
    setError(null);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: form.get('nombre'),
          email: form.get('email'),
          website: form.get('website'),
          autorizacion: form.get('autorizacion') === 'on',
          urlOrigen: window.location.href,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      track('lead_form_submit', { page: window.location.pathname });
      setStatus(data.sent ? 'sent' : 'saved');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'No pudimos registrar tus datos.');
      setStatus('idle');
    }
  }

  return (
    <section className="lead-form font-inter" aria-labelledby="lead-form-title">
      <h2 id="lead-form-title" className="font-fraunces">Mini guía gratis de sueño</h2>
      {status === 'sent' || status === 'saved' ? (
        <p role="status">
          {status === 'sent'
            ? '¡Listo! Revisa tu correo (y la carpeta de spam).'
            : '¡Gracias! Quedaste registrado y te enviaremos la guía por correo.'}
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label>
            Nombre
            <input type="text" name="nombre" autoComplete="name" maxLength={120} required />
          </label>
          <label>
            Correo electrónico
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="lead-form-trap" />
          <label className="lead-form-consent">
            <input type="checkbox" name="autorizacion" required />
            <span>
              Autorizo el tratamiento de mis datos según la{' '}
              <Link href="/politica-de-privacidad">Política de Privacidad</Link>.
            </span>
          </label>
          {error && <p role="alert" className="lead-form-error">{error}</p>}
          <button type="submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Enviando…' : 'Recibir la guía'}
          </button>
        </form>
      )}
    </section>
  );
}
