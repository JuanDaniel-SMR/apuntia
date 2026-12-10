-- Apuntia · base de datos (pégalo en Supabase → SQL Editor → New query → Run)
-- Una fila por usuario y tema con su progreso.
create table if not exists public.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Cada usuario solo puede ver y cambiar SU progreso.
alter table public.progress enable row level security;

drop policy if exists "ver mi progreso" on public.progress;
drop policy if exists "crear mi progreso" on public.progress;
drop policy if exists "cambiar mi progreso" on public.progress;
drop policy if exists "borrar mi progreso" on public.progress;
create policy "ver mi progreso" on public.progress for select using (auth.uid() = user_id);
create policy "crear mi progreso" on public.progress for insert with check (auth.uid() = user_id);
create policy "cambiar mi progreso" on public.progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "borrar mi progreso" on public.progress for delete using (auth.uid() = user_id);

-- Permiso para que los usuarios con sesión usen la tabla desde la app
grant select, insert, update, delete on public.progress to authenticated;
