-- Apuntia · avisos diarios (Supabase → SQL Editor → Run, DESPUÉS de crear la función "recordatorio").
-- Antes de ejecutarlo, cambia TU_SECRETO por la misma palabra secreta que pusiste en CRON_SECRET.

alter table public.profiles add column if not exists last_study date;

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  sub jsonb not null,
  tz text,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "mis avisos" on public.push_subs;
create policy "mis avisos" on public.push_subs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.push_subs to authenticated;

-- Todos los días a las 17:00 UTC (18:00 en España en invierno, 19:00 en verano)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('apuntia-recordatorio') where exists (select 1 from cron.job where jobname = 'apuntia-recordatorio');
select cron.schedule('apuntia-recordatorio', '0 17 * * *', $$
  select net.http_post(
    url := 'https://tyrljaxldmhjsickrqdw.supabase.co/functions/v1/hyper-worker',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "TU_SECRETO"}'::jsonb,
    body := '{}'::jsonb
  );
$$);
