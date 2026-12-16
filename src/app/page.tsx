import React from "react";
import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Services from "@/components/sections/Services";
import Stats from "@/components/sections/Stats";
import Testimonials from "@/components/sections/Testimonials";
import LeadForm from "@/components/ui/LeadForm";
import Shop from "@/components/sections/Shop";
import { createClient } from "@/lib/supabase/server";
import { JsonLd, organization, person } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/seo";
import { AGE_RANGE } from "@/lib/site";
import type { Product } from "@/lib/types";

export const metadata: Metadata = buildMetadata({
  title: "Coach de Sueño Infantil y Alimentación | The Mom Coach",
  description: `Sueño y alimentación infantil de ${AGE_RANGE}: programas personalizados y respetuosos, guiados por Denisse, consultora certificada.`,
  path: "/",
});

export default async function Home() {
  const supabase = await createClient();
  const { data: featuredProducts } = await supabase
    .from('products')
    .select('*')
    .eq('is_published', true)
    .eq('is_popular', true)
    .order('created_at', { ascending: false });

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [organization, person] }} />
      <Hero />
      <Stats />
      <About />
      <Services />
      <Testimonials />
      <LeadForm />
      <Shop products={(featuredProducts ?? []) as Product[]} />
    </>
  );
}
