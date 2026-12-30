-- Nuestro 2027 V1.4: fotos adicionales y ubicaciones. Ejecutar una vez antes de desplegar.
-- Conserva las cuentas, registros y fotos existentes. Se puede volver a ejecutar.
begin;
alter table public.entries add column if not exists photos text[] not null default '{}';
alter table public.entries add column if not exists address text not null default '';
alter table public.entries add column if not exists map_url text not null default '';
alter table public.entries drop constraint if exists our_gallery_limit;
alter table public.entries add constraint our_gallery_limit check (
 cardinality(photos)<=4 and array_position(photos,null) is null and (cardinality(photos)=0 or image<>'')
);
alter table public.entries drop constraint if exists our_location_limit;
alter table public.entries add constraint our_location_limit check (length(address)<=500 and length(map_url)<=2048);
alter table public.entries drop constraint if exists our_secret_location;
alter table public.entries add constraint our_secret_location check (
 kind<>'experience' or mode='full' or (address='' and map_url='' and cardinality(photos)=0)
);
-- Mantiene el acceso a archivos limitado a miembros y registros visibles por RLS.
drop policy if exists our_photos_read on storage.objects;
create policy our_photos_read on storage.objects for select to authenticated using (
 bucket_id='our-photos' and public.our_role() in ('admin','partner') and (
 (storage.foldername(name))[1]=auth.uid()::text or public.our_role()='admin' or
 exists(select 1 from public.entries where image='storage:'||storage.objects.name
 or ('storage:'||storage.objects.name)=any(photos))
 ));
commit;
