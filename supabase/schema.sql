-- Tablero compartido de Planeta.
-- Es un solo documento JSON. La clave anónima puede leerlo y escribirlo:
-- esta app no tiene cuentas, solo una clave opcional en el cliente.
-- No guardes secretos aquí.

create table if not exists public.workspace (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.workspace enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.workspace to anon, authenticated;

drop policy if exists "lectura del tablero" on public.workspace;
create policy "lectura del tablero"
  on public.workspace
  for select
  to anon, authenticated
  using (true);

drop policy if exists "alta del tablero" on public.workspace;
create policy "alta del tablero"
  on public.workspace
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "cambio del tablero" on public.workspace;
create policy "cambio del tablero"
  on public.workspace
  for update
  to anon, authenticated
  using (true)
  with check (true);

do $$
begin
  alter publication supabase_realtime add table public.workspace;
exception
  when duplicate_object then null;
end $$;
