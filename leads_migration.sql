-- Registros del formulario "Mini guía gratis de sueño".
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  url_origen text,
  autorizacion boolean not null check (autorizacion),
  created_at timestamptz not null default now(),
  guia_enviada_at timestamptz
);

create index if not exists leads_email_idx on public.leads (email);

-- RLS activo y sin políticas para "anon": solo el servidor (service role)
-- escribe, y los administradores autenticados pueden leer.
alter table public.leads enable row level security;

drop policy if exists "Admins pueden leer leads" on public.leads;
create policy "Admins pueden leer leads" on public.leads
  for select using (auth.role() = 'authenticated');
