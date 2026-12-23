'use client';

import { useMemo, useState } from 'react';
import { formatDateTimeCO, formatUSD } from '@/lib/format';

export interface EventRow {
  visitor_id: string;
  visitor_email: string | null;
  event_type: string;
  page_url: string | null;
  product_id: string | null;
  metadata: { name?: string } | null;
  created_at: string;
}

export interface OrderData {
  id: string;
  buyer_email: string;
  buyer_phone?: string | null;
  status: string;
  created_at: string;
  order_items: { product_id: string | null; title: string; quantity: number; price: number }[];
}

interface ProductStats {
  id: string;
  title: string;
  views: number;
  viewers: Set<string>;
  downloads: number;
  unpaid: number;
  sold: number;
  income: number;
}

type Action = 'compró' | 'no terminó de pagar' | 'descargó' | 'miró';

interface Person {
  email: string;
  name: string | null;
  phone: string | null;
  last: string;
  actions: Map<string, Action>;
}

const PERIODS = [7, 30, 90];
const RANK: Record<Action, number> = { miró: 0, descargó: 1, 'no terminó de pagar': 2, compró: 3 };
const PRODUCT_URL = /^\/tienda\/([0-9a-f-]{36})/i;

export default function AnalyticsDashboard({
  events,
  products,
  orders,
  now,
}: {
  events: EventRow[];
  products: { id: string; title: string }[];
  orders: OrderData[];
  now: string;
}) {
  const [days, setDays] = useState(30);
  const [productId, setProductId] = useState<string | null>(null);

  const { stats, people, anonymous } = useMemo(() => {
    const from = new Date(now).getTime() - days * 86_400_000;
    const inRange = (date: string) => new Date(date).getTime() >= from;

    const byProduct = new Map<string, ProductStats>(
      products.map((p) => [
        p.id,
        { id: p.id, title: p.title, views: 0, viewers: new Set<string>(), downloads: 0, unpaid: 0, sold: 0, income: 0 },
      ])
    );

    // Un visitante queda identificado si alguna vez dejó su correo.
    const emailOf = new Map<string, string>();
    const nameOf = new Map<string, string>();
    for (const e of events) {
      if (!e.visitor_email) continue;
      const email = e.visitor_email.toLowerCase();
      if (!emailOf.has(e.visitor_id)) emailOf.set(e.visitor_id, email);
      if (e.metadata?.name) nameOf.set(email, e.metadata.name);
    }

    const persons = new Map<string, Person>();
    const note = (email: string, product: string, action: Action, date: string, phone?: string | null) => {
      const key = email.toLowerCase();
      const person: Person = persons.get(key) ?? { email: key, name: nameOf.get(key) ?? null, phone: null, last: date, actions: new Map<string, Action>() };
      const previous = person.actions.get(product);
      if (!previous || RANK[action] > RANK[previous]) person.actions.set(product, action);
      if (date > person.last) person.last = date;
      if (phone) person.phone = phone;
      persons.set(key, person);
    };

    const anonymousViewers = new Set<string>();
    for (const e of events) {
      if (!inRange(e.created_at)) continue;
      const id = e.product_id ?? e.page_url?.match(PRODUCT_URL)?.[1];
      const product = id ? byProduct.get(id) : undefined;
      if (!product) continue;
      const download = e.event_type === 'product_download';
      if (!download && e.event_type !== 'page_view') continue;

      if (download) product.downloads += 1;
      else {
        product.views += 1;
        product.viewers.add(e.visitor_id);
      }

      const email = e.visitor_email ?? emailOf.get(e.visitor_id);
      if (email) note(email, product.id, download ? 'descargó' : 'miró', e.created_at);
      else anonymousViewers.add(e.visitor_id);
    }

    for (const order of orders) {
      if (!inRange(order.created_at)) continue;
      const paid = order.status === 'approved';
      for (const item of order.order_items) {
        const product = item.product_id ? byProduct.get(item.product_id) : undefined;
        if (!product) continue;
        if (paid) {
          product.sold += item.quantity;
          product.income += item.price * item.quantity;
        } else product.unpaid += 1;
        note(order.buyer_email, product.id, paid ? 'compró' : 'no terminó de pagar', order.created_at, order.buyer_phone);
      }
    }

    return {
      stats: [...byProduct.values()]
        .filter((p) => p.views || p.downloads || p.sold || p.unpaid)
        .sort((a, b) => b.sold - a.sold || b.viewers.size - a.viewers.size),
      people: [...persons.values()].sort((a, b) => b.last.localeCompare(a.last)),
      anonymous: anonymousViewers.size,
    };
  }, [events, products, orders, days, now]);

  const titles = new Map(products.map((p) => [p.id, p.title]));
  const selected = stats.find((p) => p.id === productId) ?? null;
  const shownPeople = selected ? people.filter((p) => p.actions.has(selected.id)) : people;
  const shownStats = selected ? [selected] : stats;

  const kpis = [
    { label: 'Veces que vieron productos', value: shownStats.reduce((s, p) => s + p.views, 0).toLocaleString('es-CO') },
    { label: 'Descargas', value: shownStats.reduce((s, p) => s + p.downloads, 0).toLocaleString('es-CO') },
    { label: 'Unidades vendidas', value: shownStats.reduce((s, p) => s + p.sold, 0).toLocaleString('es-CO') },
    { label: 'Ventas', value: formatUSD(shownStats.reduce((s, p) => s + p.income, 0)) },
  ];

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title font-fraunces">Tus productos</h1>
          <p className="analytics-subtitle font-inter">Qué miran, qué compran y quiénes son — últimos {days} días</p>
        </div>
        <div className="analytics-pills">
          {PERIODS.map((d) => (
            <button key={d} className={`analytics-pill${days === d ? ' active' : ''}`} onClick={() => setDays(d)}>
              {d} días
            </button>
          ))}
        </div>
      </div>

      <div className="analytics-kpis">
        {kpis.map((k) => (
          <div key={k.label} className="analytics-kpi-card">
            <div>
              <p className="analytics-kpi-value font-fraunces">{k.value}</p>
              <p className="analytics-kpi-label font-inter">{k.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="analytics-table-card">
        <h3 className="analytics-chart-title font-fraunces">Productos (toca uno para ver quiénes)</h3>
        <div className="analytics-table-wrap">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Personas que lo vieron</th>
                <th>Descargas</th>
                <th>Sin terminar de pagar</th>
                <th>Vendidos</th>
                <th>Ventas</th>
              </tr>
            </thead>
            <tbody>
              {stats.length === 0 && (
                <tr><td colSpan={6} className="analytics-empty-row">Sin movimiento en este período</td></tr>
              )}
              {stats.map((p) => (
                <tr key={p.id} style={p.id === selected?.id ? { background: '#71B0B422' } : undefined}>
                  <td>
                    <button className="analytics-product-btn" onClick={() => setProductId(p.id === selected?.id ? null : p.id)}>
                      {p.title}
                    </button>
                  </td>
                  <td>{p.viewers.size}</td>
                  <td>{p.downloads}</td>
                  <td>{p.unpaid}</td>
                  <td>{p.sold}</td>
                  <td>{formatUSD(p.income)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="analytics-table-card">
        <h3 className="analytics-chart-title font-fraunces">
          {selected ? `Quiénes: ${selected.title}` : 'Personas interesadas'}
        </h3>
        {selected && (
          <button className="analytics-pill" onClick={() => setProductId(null)}>Ver todos los productos</button>
        )}
        <div className="analytics-table-wrap">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Persona</th>
                <th>WhatsApp</th>
                <th>Qué hizo</th>
                <th>Última vez</th>
              </tr>
            </thead>
            <tbody>
              {shownPeople.length === 0 && (
                <tr><td colSpan={4} className="analytics-empty-row">Nadie ha dejado sus datos todavía</td></tr>
              )}
              {shownPeople.slice(0, 100).map((person) => (
                <tr key={person.email}>
                  <td>
                    {person.name && <strong>{person.name}<br /></strong>}
                    <a href={`mailto:${person.email}`}>{person.email}</a>
                  </td>
                  <td>
                    {person.phone ? (
                      <a href={`https://wa.me/${person.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                        {person.phone}
                      </a>
                    ) : '—'}
                  </td>
                  <td>
                    {[...person.actions]
                      .filter(([id]) => !selected || id === selected.id)
                      .map(([id, action]) => (
                        <div key={id}><strong>{action}</strong> · {titles.get(id)}</div>
                      ))}
                  </td>
                  <td>{formatDateTimeCO(person.last, { dateStyle: 'short', timeStyle: 'short' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="analytics-subtitle font-inter">
          Además, {anonymous} visitantes miraron productos sin dejar sus datos: de ellos no es posible saber quiénes son.
        </p>
      </div>
    </div>
  );
}
