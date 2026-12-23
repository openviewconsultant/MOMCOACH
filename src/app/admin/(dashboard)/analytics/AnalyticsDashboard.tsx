'use client';

import { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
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
const DAY = 86_400_000;
// Un solo tono por gráfico (cada uno muestra una sola medida).
const TEAL = '#3F8489';
const INDIGO = '#4C577C';

const dayKey = (date: string | number) =>
  new Date(date).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
const shortDay = (key: string) => `${Number(key.slice(8))}/${Number(key.slice(5, 7))}`;

const productOf = (e: EventRow) => e.product_id ?? e.page_url?.match(PRODUCT_URL)?.[1];

/** Totales y serie diaria de un período, para un producto o para todos. */
function summarize(
  events: EventRow[],
  orders: OrderData[],
  known: Set<string>,
  from: number,
  to: number,
  only: string | null
) {
  const inRange = (date: string) => {
    const t = new Date(date).getTime();
    return t >= from && t < to;
  };
  const matches = (id: string | null | undefined): id is string =>
    Boolean(id && known.has(id) && (!only || id === only));

  const series = new Map<string, { day: string; views: number; income: number }>();
  for (let t = from + DAY; t <= to; t += DAY) {
    const key = dayKey(t);
    series.set(key, { day: shortDay(key), views: 0, income: 0 });
  }

  const viewers = new Set<string>();
  const checkout = new Set<string>();
  const buyers = new Set<string>();
  let views = 0, downloads = 0, sold = 0, income = 0, paidOrders = 0;

  for (const e of events) {
    if (!inRange(e.created_at) || !matches(productOf(e))) continue;
    if (e.event_type === 'product_download') downloads += 1;
    if (e.event_type !== 'page_view') continue;
    views += 1;
    viewers.add(e.visitor_id);
    const point = series.get(dayKey(e.created_at));
    if (point) point.views += 1;
  }

  for (const order of orders) {
    if (!inRange(order.created_at)) continue;
    const items = order.order_items.filter((i) => matches(i.product_id));
    if (!items.length) continue;
    const email = order.buyer_email.toLowerCase();
    checkout.add(email);
    if (order.status !== 'approved') continue;
    buyers.add(email);
    paidOrders += 1;
    const amount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    income += amount;
    sold += items.reduce((sum, i) => sum + i.quantity, 0);
    const point = series.get(dayKey(order.created_at));
    if (point) point.income += amount;
  }

  return {
    views, downloads, sold, income,
    ticket: paidOrders ? income / paidOrders : 0,
    viewers: viewers.size,
    checkout: checkout.size,
    buyers: buyers.size,
    series: [...series.values()],
  };
}

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return <p className="analytics-delta">Sin datos anteriores para comparar</p>;
  const change = Math.round(((now - before) / before) * 100);
  return (
    <p className={`analytics-delta${change > 0 ? ' up' : change < 0 ? ' down' : ''}`}>
      {change > 0 ? '▲' : change < 0 ? '▼' : '='} {Math.abs(change)}% vs. período anterior
    </p>
  );
}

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

  const { current, previous } = useMemo(() => {
    const end = new Date(now).getTime();
    const known = new Set(products.map((p) => p.id));
    return {
      current: summarize(events, orders, known, end - days * DAY, end + 1, productId),
      previous: summarize(events, orders, known, end - 2 * days * DAY, end - days * DAY, productId),
    };
  }, [events, orders, products, days, now, productId]);

  const top = [...stats]
    .sort((a, b) => b.viewers.size - a.viewers.size)
    .slice(0, 8)
    .map((p) => ({ id: p.id, name: p.title.length > 30 ? `${p.title.slice(0, 29)}…` : p.title, people: p.viewers.size }));

  const funnel = [
    { label: 'Miraron', value: current.viewers },
    { label: 'Fueron a pagar', value: current.checkout },
    { label: 'Compraron', value: current.buyers },
  ];
  const funnelMax = Math.max(1, ...funnel.map((f) => f.value));

  const num = (v: number) => v.toLocaleString('es-CO');
  const kpis = [
    { label: 'Personas que miraron', key: 'viewers' as const, format: num },
    { label: 'Descargas', key: 'downloads' as const, format: num },
    { label: 'Unidades vendidas', key: 'sold' as const, format: num },
    { label: 'Ventas', key: 'income' as const, format: formatUSD },
    { label: 'Compra promedio', key: 'ticket' as const, format: formatUSD },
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

      <div className="analytics-kpis analytics-kpis-products">
        {kpis.map((k) => (
          <div key={k.label} className="analytics-kpi-card">
            <div>
              <p className="analytics-kpi-label font-inter">{k.label}</p>
              <p className="analytics-kpi-value font-fraunces">{k.format(current[k.key])}</p>
              <Delta now={current[k.key]} before={previous[k.key]} />
            </div>
          </div>
        ))}
      </div>

      <div className="analytics-charts-grid">
        <div className="analytics-chart-card analytics-chart-wide">
          <h3 className="analytics-chart-title font-fraunces">
            Visitas a {selected ? selected.title : 'productos'} por día
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={current.series}>
              <CartesianGrid stroke="#eee" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} minTickGap={24} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} width={32} />
              <Tooltip />
              <Area type="linear" dataKey="views" name="Visitas" stroke={TEAL} strokeWidth={2} fill={TEAL} fillOpacity={0.12} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="analytics-chart-card analytics-chart-wide">
          <h3 className="analytics-chart-title font-fraunces">Ventas por día (USD)</h3>
          {current.income > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={current.series}>
                <CartesianGrid stroke="#eee" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} minTickGap={24} />
                <YAxis tick={{ fontSize: 11 }} width={48} />
                <Tooltip formatter={(v) => formatUSD(Number(v))} />
                <Bar dataKey="income" name="Ventas" fill={INDIGO} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="analytics-no-data">Sin ventas en este período</p>
          )}
        </div>

        <div className="analytics-chart-card">
          <h3 className="analytics-chart-title font-fraunces">Productos más mirados</h3>
          {top.length > 0 ? (
            <ResponsiveContainer width="100%" height={top.length * 36 + 20}>
              <BarChart data={top} layout="vertical" margin={{ right: 32 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar
                  dataKey="people"
                  name="Personas"
                  fill={TEAL}
                  barSize={18}
                  radius={[0, 4, 4, 0]}
                  cursor="pointer"
                  onClick={(_, index) => setProductId(top[index].id === productId ? null : top[index].id)}
                >
                  <LabelList dataKey="people" position="right" style={{ fontSize: 11, fill: '#444' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="analytics-no-data">Sin datos en este período</p>
          )}
        </div>

        <div className="analytics-chart-card">
          <h3 className="analytics-chart-title font-fraunces">Del interés a la compra</h3>
          {funnel.map((step) => (
            <div key={step.label} className="analytics-funnel-row font-inter">
              <div className="analytics-funnel-head">
                <span>{step.label}</span>
                <strong>{num(step.value)}</strong>
              </div>
              <div className="analytics-funnel-track">
                <div className="analytics-funnel-bar" style={{ width: `${(step.value / funnelMax) * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="analytics-delta">
            {current.viewers
              ? `Compran ${((current.buyers / current.viewers) * 100).toFixed(1)}% de quienes miran (aproximado)`
              : 'Sin visitas en este período'}
          </p>
        </div>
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
