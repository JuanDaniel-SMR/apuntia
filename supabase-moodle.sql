-- Apuntia · entregas del calendario de Moodle para toda la clase
-- Antes de ejecutarlo, cambia TU_SECRETO por la misma palabra que pusiste en CRON_SECRET.

create table if not exists public.moodle_eventos (
  uid text primary key,
  titulo text not null,
  curso text,
  fecha timestamptz not null,
  descripcion text,
  url text,
  actualizado timestamptz default now()
);
alter table public.moodle_eventos enable row level security;
drop policy if exists "todos ven las entregas" on public.moodle_eventos;
create policy "todos ven las entregas" on public.moodle_eventos for select to anon, authenticated using (true);
grant select on public.moodle_eventos to anon, authenticated;

-- Todos los días a las 07:00 UTC (8:00 en España en invierno, 9:00 en verano)
select cron.unschedule('apuntia-moodle') where exists (select 1 from cron.job where jobname = 'apuntia-moodle');
select cron.schedule('apuntia-moodle', '0 7 * * *', $$
  select net.http_post(
    url := 'https://tyrljaxldmhjsickrqdw.supabase.co/functions/v1/moodle-calendario',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "TU_SECRETO"}'::jsonb,
    body := '{}'::jsonb
  );
$$);

-- Para cargarlo ahora mismo sin esperar a mañana, ejecuta también esta línea (con tu secreto):
select net.http_post(url := 'https://tyrljaxldmhjsickrqdw.supabase.co/functions/v1/moodle-calendario', headers := '{"Content-Type": "application/json", "x-cron-secret": "TU_SECRETO"}'::jsonb, body := '{}'::jsonb);
