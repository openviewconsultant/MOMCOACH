import { createClient } from '@/lib/supabase/server';
import AnalyticsDashboard, { type EventRow, type OrderData } from './AnalyticsDashboard';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const supabase = await createClient();

  const since = new Date();
  since.setDate(since.getDate() - 180);
  const sinceIso = since.toISOString();

  // Supabase devuelve máximo 1000 filas por consulta: se pide por páginas
  // para que los totales no queden recortados.
  const events: EventRow[] = [];
  for (let from = 0; from < 40000; from += 1000) {
    const { data, error } = await supabase
      .from('analytics_events')
      .select('visitor_id, visitor_email, event_type, page_url, product_id, metadata, created_at')
      .gte('created_at', sinceIso)
      .or('event_type.eq.product_download,event_type.eq.consent_given,page_url.like./tienda/%')
      .neq('event_type', 'click')
      .order('created_at', { ascending: false })
      .range(from, from + 999);
    if (error) console.error('Error leyendo analytics', error);
    events.push(...((data ?? []) as EventRow[]));
    if (!data || data.length < 1000) break;
  }

  const [{ data: products }, { data: orders }] = await Promise.all([
    supabase.from('products').select('id, title'),
    supabase
      .from('orders')
      .select('*')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(1000),
  ]);

  // Igual que en Pedidos: los artículos se consultan aparte (por tandas).
  const ids = (orders ?? []).map((o) => o.id);
  const items: (OrderData['order_items'][number] & { order_id: string })[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase
      .from('order_items')
      .select('order_id, product_id, title, quantity, price')
      .in('order_id', ids.slice(i, i + 200));
    items.push(...(data ?? []));
  }

  return (
    <AnalyticsDashboard
      events={events}
      products={products ?? []}
      orders={(orders ?? []).map((o) => ({
        ...o,
        order_items: items.filter((i) => i.order_id === o.id),
      })) as OrderData[]}
      now={new Date().toISOString()}
    />
  );
}
