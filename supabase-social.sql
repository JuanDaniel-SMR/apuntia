-- Apuntia · amigos, chat y ranking (pégalo en Supabase → SQL Editor → New query → Run)

-- 1) Perfiles públicos: nombre de usuario y estadísticas (sin email)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  name text not null default '' check (char_length(name) <= 30),
  tests int not null default 0,
  xp int not null default 0,
  streak int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "perfiles visibles" on public.profiles;
drop policy if exists "crear mi perfil" on public.profiles;
drop policy if exists "editar mi perfil" on public.profiles;
create policy "perfiles visibles" on public.profiles for select to authenticated using (true);
create policy "crear mi perfil" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "editar mi perfil" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
grant select, insert, update on public.profiles to authenticated;

-- 2) Amistades: una solicitud pasa de 'pending' a 'accepted'
create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index if not exists friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
alter table public.friendships enable row level security;
drop policy if exists "ver mis amistades" on public.friendships;
drop policy if exists "pedir amistad" on public.friendships;
drop policy if exists "aceptar amistad" on public.friendships;
drop policy if exists "borrar amistad" on public.friendships;
create policy "ver mis amistades" on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
create policy "pedir amistad" on public.friendships for insert to authenticated with check (auth.uid() = requester and status = 'pending');
create policy "aceptar amistad" on public.friendships for update to authenticated using (auth.uid() = addressee) with check (auth.uid() = addressee and status = 'accepted');
create policy "borrar amistad" on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));
grant select, insert, update, delete on public.friendships to authenticated;

create or replace function public.son_amigos(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where status = 'accepted'
    and ((requester = a and addressee = b) or (requester = b and addressee = a)));
$$;

-- 3) Mensajes: solo entre amigos, máximo 500 caracteres
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists messages_pair on public.messages (least(sender, receiver), greatest(sender, receiver), created_at);
alter table public.messages enable row level security;
drop policy if exists "ver mis mensajes" on public.messages;
drop policy if exists "enviar a amigos" on public.messages;
create policy "ver mis mensajes" on public.messages for select to authenticated using (auth.uid() in (sender, receiver));
create policy "enviar a amigos" on public.messages for insert to authenticated with check (auth.uid() = sender and public.son_amigos(sender, receiver));
grant select, insert on public.messages to authenticated;

-- 4) Mensajes en directo
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
