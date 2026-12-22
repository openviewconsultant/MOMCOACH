import React from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { Product } from '@/lib/types';

import ServiceBookingButton from '@/components/ui/ServiceBookingButton';
import Reveal from '@/components/ui/Reveal';
import CategoryDigitalShop from '@/components/tienda/CategoryDigitalShop';
import { JsonLd, productJsonLd } from '@/lib/jsonld';
import { buildMetadata } from '@/lib/seo';
import '@/app/tienda/tienda.css';
import './sueno.css';
import DiscountBadge from '@/components/ui/DiscountBadge';
import { finalPrice, hasDiscount } from '@/lib/pricing';

// Los servicios fijos de respaldo no traen descuento; los de la base de datos sí.
const promoOf = (service: object) => service as { oldPrice?: string | null; discount?: Product | null };

export const metadata = buildMetadata({
  title: 'Programas de Sueño Infantil | The Mom Coach',
  description: 'Programas y planes de sueño infantil personalizados para bebés de 0 meses a 6 años.',
  path: '/sueno',
  image: '/wp-content/uploads/2021/03/DSC08615-scaled-e1705349424305-600x600.jpg',
});

const fallbackServices = [
  {
    id: 'fs-1',
    title: 'Programa Recién Nacidos (0 a 4 meses)',
    price: 'USD $95',
    priceNumber: 95,
    tag: 'Acompañamiento desde el primer día',
    desc: 'Diseñado para crear bases saludables de sueño desde los primeros días. Aprende sobre ventanas de sueño, ambiente ideal y ritmos biológicos sin presiones.',
    features: [
      'Guía paso a paso de hábitos saludables',
      'Llamadas grupales de seguimiento',
      'Acompañamiento vía WhatsApp',
      'Contenido grabado a tu disposición',
    ],
    whatsappText: 'Hola! Quiero información sobre el Programa Recién Nacidos',
    calLink: 'open-view-consultant-7ng550/30min',
    popular: false,
    image: '/recien-nacidos.jpg',
    paymentProvider: 'mercadopago' as const,
    hotmartUrl: null as string | null,
    calendarId: null as string | null,
  },
  {
    id: 'fs-2',
    title: 'Plan de Sueño Infantil (4 meses a 6 años)',
    price: 'USD $280',
    priceNumber: 280,
    tag: 'Acompañamiento 1 a 1',
    desc: 'Un plan totalmente personalizado según el temperamento de tu hijo y la dinámica familiar, con seguimiento diario para lograr noches completas y descanso continuo.',
    features: [
      'Evaluación inicial completa del caso',
      'Plan personalizado escrito',
      'Llamada 1 a 1',
      '2 semanas de seguimiento vía WhatsApp',
    ],
    whatsappText: 'Hola! Quiero reservar el Plan de Sueño Infantil (4m a 6 años)',
    calLink: 'open-view-consultant-7ng550/30min',
    popular: true,
    image: '/wp-content/uploads/2021/03/DSC08615-scaled-e1705349424305-600x600.jpg',
    paymentProvider: 'mercadopago' as const,
    hotmartUrl: null as string | null,
    calendarId: null as string | null,
  },
  {
    id: 'fs-3',
    title: 'Llamada de Consulta',
    price: 'USD $75',
    priceNumber: 75,
    tag: 'Orientación inicial',
    desc: 'Una breve llamada de orientación inicial, ideal si necesitas resolver dudas puntuales sobre regresiones de sueño, transiciones de siestas, viajes o ajustar un plan que ya tenías.',
    features: [
      'Videollamada de 45 minutos 1 a 1',
      'Análisis de la rutina actual',
      'Recomendaciones escritas al finalizar',
    ],
    whatsappText: 'Hola! Quiero agendar una Llamada de consulta de sueño',
    calLink: 'open-view-consultant-7ng550/30min',
    popular: false,
    image: '/wp-content/uploads/2024/01/DSC00073-scaled-e1705350168224-600x600.jpg',
    paymentProvider: 'mercadopago' as const,
    hotmartUrl: null as string | null,
    calendarId: null as string | null,
  },
];

const childOutcomes = [
  'Dormir tramos más largos durante la noche (de 10 a 12 horas).',
  'Aprender a conciliar el sueño de forma independiente.',
  'Establecer horarios de sueño más predecibles y acordes con sus necesidades.',
  'Construir asociaciones positivas con su habitación, su cuna o cama y la hora de dormir.',
];

const parentOutcomes = [
  'Dormir mejor y recuperar descanso de calidad.',
  'Tener mayor claridad y previsibilidad sobre los horarios, siestas y noches de tu bebé.',
  'Aprender a acompañar a tu bebé para que pueda ir a la cuna despierto y tranquilo.',
  'Sentirte más seguro y tranquilo al momento de tomar decisiones sobre su sueño.',
];

export default async function SuenoPage() {
  const supabase = await createClient();
  const { data: rawProducts } = await supabase
    .from('products')
    .select('*')
    .eq('is_published', true)
    .or('category.eq.Sueño infantil,price.eq.0')
    .order('created_at', { ascending: false });

  const productsList = (rawProducts ?? []) as Product[];
  // Free downloads are shown regardless of topic (matches the legacy
  // site's behavior of promoting every lead magnet on every content page).
  const freebies = productsList.filter((p) => p.price === 0);

  const sleepProductsList = productsList.filter((p) => p.category === 'Sueño infantil');
  const dbServices = sleepProductsList.filter((p) => p.product_type === 'service');
  const dbGuides = sleepProductsList.filter((p) => p.product_type !== 'service' && p.price > 0);

  const sleepServices = dbServices.length > 0 ? dbServices.map((p) => ({
    id: p.id,
    title: p.title,
    price: p.price === 0 ? 'Gratis' : `USD $${finalPrice(p)}`,
    priceNumber: finalPrice(p),
    oldPrice: hasDiscount(p) ? `USD $${p.price}` : null,
    discount: p,
    calendarId: p.booking_calendar_id,
    tag: p.subtitle || 'Sueño Infantil',
    desc: p.description,
    features: Array.isArray(p.features) ? p.features : [],
    whatsappText: p.whatsapp_text || `Hola! Quiero información sobre ${p.title}`,
    calLink: p.cal_link || 'open-view-consultant-7ng550/30min',
    popular: Boolean(p.is_popular),
    image: p.cover_image_url,
    paymentProvider: p.payment_provider,
    hotmartUrl: p.hotmart_url,
  })) : fallbackServices;

  return (
    <div style={{ paddingTop: '120px', paddingBottom: '80px', backgroundColor: 'transparent', minHeight: '100vh' }}>
      {sleepServices.map((s) => (
        <JsonLd
          key={s.id}
          data={productJsonLd({
            name: s.title,
            price: s.priceNumber,
            description: s.desc,
            image: s.image,
            path: s.id.startsWith('fs-') ? '/sueno' : `/tienda/${s.id}`,
            type: 'service',
          })}
        />
      ))}
      <div style={{ padding: '0 5%' }}>
        
        <Link href="/" className="font-inter" style={{ color: 'var(--color-blue-gray)', fontSize: '0.9rem', display: 'inline-block', marginBottom: '24px' }}>
          ← Volver al inicio
        </Link>

        {/* Header */}
        <Reveal as="div" style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 64px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-turquoise-strong)' }} className="font-inter">
            Programas de Sueño Infantil
          </span>
          <h1 className="font-fraunces" style={{ fontSize: 'clamp(1.9rem, 7vw, 3rem)', color: 'var(--color-blue-gray)', marginTop: '8px', marginBottom: '16px' }}>
            Volver a dormir, Sí es posible.
          </h1>
        </Reveal>

        {/* Intro banner */}
        <Reveal as="div" className="sueno-intro">
          <h2 className="font-fraunces sueno-intro-title">
            Familias Descansadas<br />
            <em>= Familias Felices</em>
          </h2>
          <p className="font-inter sueno-intro-text">
            Como mamá, sé lo importante que es seguir nuestro instinto. Por eso mis programas de sueño
            tienen un enfoque completamente personalizado y acompañamiento diario. Conseguiremos que
            todos en casa obtengan el descanso que necesitan — sin métodos que impliquen dejarlo llorar.
          </p>
        </Reveal>

        {/* Services Cards Grid (de pago) */}
        <Reveal as="div" style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 36px' }}>
          <h2 className="font-fraunces" style={{ fontSize: 'clamp(1.55rem, 5vw, 2.2rem)', color: 'var(--color-blue-gray)', marginTop: '8px' }}>
            Acompañamiento 1 a 1
          </h2>
        </Reveal>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '32px', marginBottom: '80px' }}>
          {sleepServices.map((service, sIdx) => (
            <Reveal
              key={service.id}
              as="div"
              delay={sIdx * 100}
              style={{
                background: 'white',
                borderRadius: '24px',
                boxShadow: service.popular ? 'var(--shadow-lg)' : 'var(--shadow-md)',
                border: service.popular ? '2px solid var(--color-turquoise)' : '1px solid rgba(0,0,0,0.06)',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: '1 1 320px',
                maxWidth: '560px',
              }}
            >
              {service.popular && (
                <span style={{ position: 'absolute', top: '-14px', right: '24px', background: 'var(--color-turquoise-strong)', color: 'white', fontSize: '0.75rem', fontWeight: 600, padding: '4px 12px', borderRadius: '12px', textTransform: 'uppercase', zIndex: 2 }} className="font-inter">
                  Más popular
                </span>
              )}
              {service.image && (
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 10', borderRadius: '24px 24px 0 0', overflow: 'hidden' }}>
                  {service.id.startsWith('fs-') ? (
                    <img
                      src={service.image}
                      alt={service.title}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <Link href={`/tienda/${service.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
                      <img
                        src={service.image}
                        alt={service.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </Link>
                  )}
                  {promoOf(service).discount && <DiscountBadge product={promoOf(service).discount!} />}
                </div>
              )}
              <div style={{ padding: '32px 32px 36px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexGrow: 1 }}>
                <div>
                  <h3 className="font-fraunces" style={{ fontSize: '1.75rem', color: 'var(--color-blue-gray)', marginTop: '6px', marginBottom: '12px' }}>
                    {service.id.startsWith('fs-') ? (
                      service.title
                    ) : (
                      <Link href={`/tienda/${service.id}`} style={{ color: 'inherit' }}>
                        {service.title}
                      </Link>
                    )}
                  </h3>
                  <p className="font-fraunces" style={{ fontSize: 'clamp(1.55rem, 5vw, 2.2rem)', color: 'var(--color-turquoise-strong)', marginBottom: '16px' }}>
                    {promoOf(service).oldPrice && <span className="dc-old-price" style={{ fontSize: '0.6em' }}>{promoOf(service).oldPrice}</span>}
                    {service.price}
                  </p>
                  {service.id.startsWith('fs-') ? (
                    <p className="font-inter" style={{ fontSize: '0.92rem', lineHeight: 1.6, color: 'var(--foreground)', opacity: 0.85, marginBottom: '24px' }}>
                      {service.desc}
                    </p>
                  ) : (
                    <Link href={`/tienda/${service.id}`} className="font-inter" style={{ display: 'inline-block', marginBottom: '24px', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-turquoise-strong)' }}>
                      Ver todos los detalles →
                    </Link>
                  )}
                  {service.features.length > 0 && (
                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px 0' }}>
                      {service.features.map((feat, fIdx) => (
                        <li key={fIdx} className="font-inter" style={{ fontSize: '0.88rem', color: 'var(--foreground)', opacity: 0.9, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: 'var(--color-turquoise-strong)', fontWeight: 'bold' }}>✓</span> {feat}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {service.id.startsWith('fs-') ? (
                  <ServiceBookingButton
                    productId={service.id}
                    title={service.title}
                    price={service.priceNumber}
                    calendarId={service.calendarId}
                    popular={service.popular}
                    buttonText="Solicitar Programa"
                  />
                ) : (
                  <Link
                    href={`/tienda/${service.id}`}
                    className={`btn btn-${service.popular ? 'primary' : 'secondary'} btn-md`}
                    style={{ width: '100%', textAlign: 'center' }}
                  >
                    {service.paymentProvider === 'hotmart' && service.hotmartUrl ? 'Comprar' : 'Solicitar Programa'}
                  </Link>
                )}
              </div>
            </Reveal>
          ))}
        </div>

        {/* Benefits */}
        <div className="sueno-benefits">
          <Reveal as="div" className="sueno-benefit-card child">
            <h3 className="font-fraunces">Con mi programa de sueño, tu hijo logrará:</h3>
            <ul>
              {childOutcomes.map((item) => (
                <li key={item} className="font-inter">{item}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal as="div" delay={120} className="sueno-benefit-card parent">
            <h3 className="font-fraunces">Con mi programa de sueño, tú lograrás:</h3>
            <ul>
              {parentOutcomes.map((item) => (
                <li key={item} className="font-inter">{item}</li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* Guides + Free downloads (interactive) */}
        <CategoryDigitalShop
          guides={dbGuides}
          freebies={freebies}
          guidesTitle="EBooks Sueño Infantil"
          guidesSubtitle="Mis mejores consejos en ebooks y guías prácticas para aplicar a tu propio ritmo."
        />

      </div>
    </div>
  );
}
