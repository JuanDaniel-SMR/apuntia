-- Apuntia · fotos de perfil
-- Pégalo en Supabase › SQL Editor › New query y pulsa Run.

-- 1) Columna para guardar la dirección de la foto
alter table public.profiles add column if not exists avatar_url text;

-- 2) Carpeta pública "avatars" (máximo 300 KB por foto, solo imágenes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 307200, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 307200, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

-- 3) Permisos: todos pueden ver las fotos; cada uno solo sube, cambia o borra la suya
drop policy if exists "avatars ver" on storage.objects;
drop policy if exists "avatars subir la mia" on storage.objects;
drop policy if exists "avatars cambiar la mia" on storage.objects;
drop policy if exists "avatars borrar la mia" on storage.objects;

create policy "avatars ver" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "avatars subir la mia" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars cambiar la mia" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars borrar la mia" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
