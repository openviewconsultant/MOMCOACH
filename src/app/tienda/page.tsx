import { finalPrice } from '@/lib/pricing';
import TiendaClient from "./TiendaClient";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { JsonLd, productJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Tienda | The Mom Coach",
  description: "Guías, recetarios, programas y asesorías de The Mom Coach para acompañarte en cada etapa de la crianza.",
  path: "/tienda",
});

export default async function TiendaPage() {
  const supabase = await createClient();
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  const list = (products ?? []) as Product[];

  return (
    <>
      {list.filter((p) => p.product_type !== 'gift_card').map((p) => (
        <JsonLd
          key={p.id}
          data={productJsonLd({ name: p.title, price: finalPrice(p), description: p.description, image: p.cover_image_url, path: `/tienda/${p.id}`, type: p.product_type })}
        />
      ))}
      <TiendaClient products={list} />
    </>
  );
}
