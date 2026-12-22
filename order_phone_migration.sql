-- WhatsApp del comprador en cada orden. Ejecutar en Supabase (SQL Editor).
alter table public.orders add column if not exists buyer_phone text;
