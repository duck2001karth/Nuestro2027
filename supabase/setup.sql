-- Ejecutar en un proyecto Supabase NUEVO y dedicado a Nuestro 2027.
-- Este script no borra tablas ni registros existentes.
begin;
create table if not exists public.members (
 id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('admin','partner')),
 created_at timestamptz not null default now()
);
create unique index if not exists members_single_role on public.members(role);
alter table public.members enable row level security;
create or replace function public.our_role() returns text
language sql stable security definer set search_path = ''
as $$ select role from public.members where id = auth.uid() $$;
revoke all on function public.our_role() from public;
grant execute on function public.our_role() to authenticated;
drop policy if exists our_members_read on public.members;
create policy our_members_read on public.members for select to authenticated using (id=auth.uid());
revoke all on public.members from anon,authenticated;
grant select on public.members to authenticated;

create table if not exists public.entries (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('experience','letter','wish','memory','gift','message','budget','history','response','settings')),
 title text not null check(char_length(title) between 1 and 120),
 body text not null default '' check(char_length(body)<=5000),
 place text not null default '',
 event_date timestamptz, reveal_at timestamptz, image text not null default '',
 mode text not null default 'full' check(mode in ('full','date','clue')),
 shared boolean not null default true,
 amount numeric(12,2) not null default 0 check(amount>=0),
 parent_id uuid references public.entries(id) on delete cascade,
 status text not null default '',
 owner uuid not null default auth.uid() references public.members(id) on delete cascade,
 created_at timestamptz not null default now(),
 constraint private_budget check(kind<>'budget' or not shared),
 constraint secret_mode check(kind<>'experience' or mode='full' or (place='' and image='' and (mode<>'date' or body=''))),
 constraint response_target check(kind<>'response' or (parent_id is not null and status in ('accepted','place','date','declined') and (status<>'place' or length(trim(place))>0) and (status<>'date' or event_date is not null)))
);
create index if not exists our_entries_kind on public.entries(kind,event_date);
create unique index if not exists our_one_response on public.entries(owner,parent_id) where kind='response';
create unique index if not exists our_one_settings on public.entries(kind) where kind='settings';
alter table public.entries enable row level security;
revoke all on public.entries from anon,authenticated;
grant select,insert,update,delete on public.entries to authenticated;
drop policy if exists our_entries_read on public.entries;
create policy our_entries_read on public.entries for select to authenticated using (
 public.our_role()='admin' or (public.our_role()='partner' and shared and (reveal_at is null or reveal_at<=now()))
);
-- La función comprueba que una respuesta pertenece a una cita visible.
create or replace function public.our_visible_experience(p_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.entries where id=p_id and kind='experience' and shared and (reveal_at is null or reveal_at<=now())) $$;
revoke all on function public.our_visible_experience(uuid) from public;
grant execute on function public.our_visible_experience(uuid) to authenticated;
drop policy if exists our_entries_insert on public.entries;
create policy our_entries_insert on public.entries for insert to authenticated with check (
 owner=auth.uid() and (
 public.our_role()='admin' or
 (public.our_role()='partner' and kind in ('wish','memory','message','response','history') and shared and reveal_at is null and amount=0 and (kind<>'response' or public.our_visible_experience(parent_id)))
 ));
drop policy if exists our_entries_update on public.entries;
create policy our_entries_update on public.entries for update to authenticated using (
 public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and kind in ('wish','memory','message','response','history'))
) with check (
 public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and kind in ('wish','memory','message','response','history') and shared and reveal_at is null and amount=0 and (kind<>'response' or public.our_visible_experience(parent_id)))
);
drop policy if exists our_entries_delete on public.entries;
create policy our_entries_delete on public.entries for delete to authenticated using (
 public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and kind in ('wish','memory','message','response','history'))
);
-- Bucket privado; el propietario puede gestionar sus fotos y la pareja
-- solo puede obtener las de registros visibles según RLS.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('our-photos','our-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
drop policy if exists our_photos_insert on storage.objects;
create policy our_photos_insert on storage.objects for insert to authenticated with check (
 bucket_id='our-photos' and public.our_role() in ('admin','partner') and (storage.foldername(name))[1]=auth.uid()::text
);
drop policy if exists our_photos_read on storage.objects;
create policy our_photos_read on storage.objects for select to authenticated using (
 bucket_id='our-photos' and public.our_role() in ('admin','partner') and (
 (storage.foldername(name))[1]=auth.uid()::text or public.our_role()='admin' or
 exists(select 1 from public.entries where image='storage:'||storage.objects.name)
 ));
drop policy if exists our_photos_delete on storage.objects;
create policy our_photos_delete on storage.objects for delete to authenticated using (
 bucket_id='our-photos' and (public.our_role()='admin' or (public.our_role()='partner' and (storage.foldername(name))[1]=auth.uid()::text))
);
commit;
-- Nuestro 2027 V1.1. Ejecutar una vez en la misma base dedicada de V1.0.
-- No elimina datos; amplía las propuestas y sus permisos.
begin;
alter table public.entries add column if not exists review_note text not null default '';
alter table public.entries drop constraint if exists entries_kind_check;
alter table public.entries add constraint entries_kind_check check(kind in ('experience','proposal','letter','wish','memory','gift','message','budget','history','response','settings'));
alter table public.entries drop constraint if exists our_proposal_check;
alter table public.entries add constraint our_proposal_check check (
 kind <> 'proposal' or (shared and reveal_at is null and mode='full' and amount=0 and parent_id is null
 and event_date is not null and length(trim(place))>0 and status in ('pending','confirmed','changes_requested','declined','completed','cancelled')
 and length(review_note)<=2000)
);
-- Evita cambiar el tipo o propietario de un registro al editarlo.
create or replace function public.our_guard_entry_update() returns trigger
language plpgsql set search_path='' as $$
begin
 if old.kind is distinct from new.kind or old.owner is distinct from new.owner then
  raise exception 'No se permite cambiar el tipo ni propietario de un registro';
 end if;
 return new;
end $$;
drop trigger if exists our_guard_entry_update on public.entries;
create trigger our_guard_entry_update before update on public.entries
for each row execute function public.our_guard_entry_update();

drop policy if exists our_entries_insert on public.entries;
create policy our_entries_insert on public.entries for insert to authenticated with check (
 owner=auth.uid() and (
 public.our_role()='admin' or
 (public.our_role()='partner' and shared and reveal_at is null and amount=0 and
  ((kind in ('wish','memory','message','response','history') and (kind<>'response' or public.our_visible_experience(parent_id))) or
   (kind='proposal' and status='pending' and review_note='' and mode='full' and parent_id is null)))
 ));
drop policy if exists our_entries_update on public.entries;
create policy our_entries_update on public.entries for update to authenticated using (
 public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and
 (kind in ('wish','memory','message','response','history') or (kind='proposal' and status in ('pending','changes_requested','declined'))))
) with check (
 public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and shared and reveal_at is null and amount=0 and
 ((kind in ('wish','memory','message','response','history') and (kind<>'response' or public.our_visible_experience(parent_id))) or
  (kind='proposal' and status='pending' and review_note='' and mode='full' and parent_id is null)))
);
drop policy if exists our_entries_delete on public.entries;
create policy our_entries_delete on public.entries for delete to authenticated using (
 public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and
 (kind in ('wish','memory','message','response','history') or (kind='proposal' and status in ('pending','changes_requested','declined'))))
);
commit;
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

-- Nuestro 2027 V1.6. Publica SOLO la fecha y el ID opaco de sobres programados.
-- No altera registros, usuarios, contraseñas ni las políticas RLS de entries.
begin;
create or replace function public.our_letter_schedule()
returns table(id uuid, reveal_at timestamptz)
language sql stable security definer set search_path=''
as $$
 select e.id,e.reveal_at
 from public.entries e
 where public.our_role() in ('admin','partner')
   and e.kind='letter' and e.shared
   and e.reveal_at>now()
 order by e.reveal_at,e.id
 limit 100
$$;
revoke all on function public.our_letter_schedule() from public,anon,authenticated;
grant execute on function public.our_letter_schedule() to authenticated;
commit;
