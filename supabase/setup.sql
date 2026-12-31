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
-- Nuestro 2027 V2.0. Migración aditiva: no modifica cartas, recuerdos ni citas.
begin;
create table if not exists public.our_games (
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('quiz','riddle','memory','wheel','box')),
 title text not null check(length(title) between 1 and 120), prompt text not null check(length(prompt) between 1 and 1000),
 options text[] not null check(cardinality(options) between 2 and 6), correct_index int not null check(correct_index>=0 and correct_index<cardinality(options)),
 points int not null check(points between 1 and 100), max_attempts int not null check(max_attempts between 1 and 10),
 available_at timestamptz, active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.our_rewards (
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 120),
 description text not null default '' check(length(description)<=1000), category text not null check(category in ('antojo','plan','detalle','ayuda')),
 cost int not null check(cost between 1 and 1000), active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.our_game_attempts (
 game_id uuid references public.our_games(id) on delete restrict, member_id uuid references public.members(id) on delete cascade,
 attempts int not null check(attempts>0), won boolean not null default false, result text not null default '', primary key(game_id,member_id)
);
create table if not exists public.our_redemptions (
 id uuid primary key, member_id uuid not null references public.members(id) on delete cascade,
 reward_id uuid references public.our_rewards(id) on delete restrict, title text not null check(length(title) between 1 and 120),
 cost int not null check(cost between 0 and 1000), note text not null default '' check(length(note)<=1000),
 status text not null default 'pending' check(status in ('pending','approved','delivered','declined')),
 reply text not null default '' check(length(reply)<=1000), created_at timestamptz not null default now()
);
create table if not exists public.our_points (
 id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id) on delete cascade,
 event_kind text not null check(event_kind in ('earned','spent','refund')), ref_id uuid not null,
 title text not null, delta int not null check(delta<>0), created_at timestamptz not null default now(),
 unique(member_id,event_kind,ref_id)
);
alter table public.our_games enable row level security;
alter table public.our_rewards enable row level security;
alter table public.our_game_attempts enable row level security;
alter table public.our_redemptions enable row level security;
alter table public.our_points enable row level security;
revoke all on public.our_games,public.our_rewards,public.our_game_attempts,public.our_redemptions,public.our_points from public,anon,authenticated;

create or replace function public.our_game_state() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r text:=public.our_role(); partner uuid; result jsonb;
begin
 if r is null then raise exception 'Acceso privado no autorizado.'; end if;
 select id into partner from public.members where role='partner';
 select jsonb_build_object(
 'games',coalesce((select jsonb_agg(case when r='admin' then to_jsonb(g) else (to_jsonb(g)-'correct_index'-'options')||jsonb_build_object('options',case when g.kind='box' then to_jsonb(array_fill(''::text,array[cardinality(g.options)])) else to_jsonb(g.options) end) end order by g.created_at desc)
 from public.our_games g where r='admin' or (g.active and (g.available_at is null or g.available_at<=now()))),'[]'::jsonb),
 'rewards',coalesce((select jsonb_agg(to_jsonb(w) order by w.created_at desc) from public.our_rewards w where r='admin' or w.active),'[]'::jsonb),
 'attempts',coalesce((select jsonb_agg(to_jsonb(a)) from public.our_game_attempts a where a.member_id=partner),'[]'::jsonb),
 'redemptions',coalesce((select jsonb_agg(to_jsonb(d) order by d.created_at desc) from public.our_redemptions d where d.member_id=partner),'[]'::jsonb),
 'history',coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from public.our_points p where p.member_id=partner),'[]'::jsonb),
 'balance',coalesce((select sum(delta) from public.our_points where member_id=partner),0)) into result;
 return result;
end $$;

create or replace function public.our_game_action(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r text:=public.our_role(); partner uuid; g public.our_games%rowtype; w public.our_rewards%rowtype; a public.our_game_attempts%rowtype; d public.our_redemptions%rowtype;
 k text; t text; body text; opts text[]; ix int; pts int; lim int; n int; won_now boolean; outcome text; target uuid; st text; v_note text; bal bigint;
begin
 if r is null then raise exception 'Acceso privado no autorizado.'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' then raise exception 'Datos inválidos.'; end if;
 if p_action in ('create_game','create_reward','toggle_game','toggle_reward','review') and r<>'admin' then raise exception 'Solo tú puedes preparar estas sorpresas desde la cuenta administradora.'; end if;
 if p_action in ('play','redeem','request') and r<>'partner' then raise exception 'Esta acción está disponible desde la cuenta de ella.'; end if;
 if p_action='create_game' then
  k:=p_data->>'kind'; t:=trim(coalesce(p_data->>'title','')); body:=trim(coalesce(p_data->>'prompt',''));
  if jsonb_typeof(p_data->'options') is distinct from 'array' then raise exception 'Agrega las opciones del juego.'; end if;
  select array_agg(trim(value) order by ord) into opts from jsonb_array_elements_text(p_data->'options') with ordinality as e(value,ord);
  ix:=coalesce((p_data->>'correct_index')::int,0); pts:=(p_data->>'points')::int; lim:=(p_data->>'max_attempts')::int;
  if k is null or k not in ('quiz','riddle','memory','wheel','box') or length(t) not between 1 and 120 or length(body) not between 1 and 1000 or coalesce(cardinality(opts),0) not between 2 and 6 or exists(select 1 from unnest(opts) x where x is null or length(x) not between 1 and 150) or ix not between 0 and cardinality(opts)-1 or pts is null or pts not between 1 and 100 or lim is null or lim not between 1 and 10 then raise exception 'Revisa el título, las opciones, los corazones y los intentos.'; end if;
  insert into public.our_games(kind,title,prompt,options,correct_index,points,max_attempts,available_at) values(k,t,body,opts,ix,pts,lim,nullif(p_data->>'available_at','')::timestamptz);
  return jsonb_build_object('message','Juego guardado con amor.');
 elsif p_action='create_reward' then
  t:=trim(coalesce(p_data->>'title','')); body:=trim(coalesce(p_data->>'description','')); k:=p_data->>'category'; pts:=(p_data->>'cost')::int;
  if length(t) not between 1 and 120 or length(body)>1000 or k is null or k not in ('antojo','plan','detalle','ayuda') or pts is null or pts not between 1 and 1000 then raise exception 'Revisa los datos del vale.'; end if;
  insert into public.our_rewards(title,description,category,cost) values(t,body,k,pts);
  return jsonb_build_object('message','Vale creado.');
 elsif p_action in ('toggle_game','toggle_reward') then
  target:=(p_data->>'id')::uuid;
  if p_action='toggle_game' then update public.our_games set active=not active where id=target;
  else update public.our_rewards set active=not active where id=target; end if;
  return jsonb_build_object('message','Visibilidad actualizada.');
 end if;
 -- Serializa el saldo y los intentos, también cuando se responde desde la cuenta admin.
 select id into partner from public.members where role='partner' for update;
 if partner is null then raise exception 'Primero configura la cuenta de ella.'; end if;
 if p_action='play' then
  select * into g from public.our_games where id=(p_data->>'id')::uuid and active and (available_at is null or available_at<=now()) for share;
  if not found then raise exception 'El juego todavía no está disponible.'; end if;
  select * into a from public.our_game_attempts where game_id=g.id and member_id=partner;
  if a.won then return jsonb_build_object('message','Ya ganaste los corazones de este juego.','won',true,'result',a.result); end if;
  n:=coalesce(a.attempts,0);
  if n>=g.max_attempts then raise exception 'Ya usaste los intentos de este juego.'; end if;
  ix:=(p_data->>'choice')::int;
  if g.kind='wheel' then ix:=floor(random()*cardinality(g.options))::int; end if;
  if ix is null or ix not between 0 and cardinality(g.options)-1 then raise exception 'Elige una opción.'; end if;
  won_now:=g.kind in ('wheel','box') or ix=g.correct_index;
  outcome:=case when won_now then g.options[ix+1] else '' end;
  insert into public.our_game_attempts(game_id,member_id,attempts,won,result) values(g.id,partner,n+1,won_now,outcome)
  on conflict(game_id,member_id) do update set attempts=excluded.attempts,won=excluded.won,result=excluded.result;
  if won_now then insert into public.our_points(member_id,event_kind,ref_id,title,delta) values(partner,'earned',g.id,g.title,g.points) on conflict do nothing; end if;
  return jsonb_build_object('won',won_now,'result',outcome,'message',case when won_now then '¡Ganaste '||g.points||' corazones!' else 'Casi, mi amor. Intentos restantes: '||(g.max_attempts-n-1) end);
 elsif p_action in ('redeem','request') then
  target:=(p_data->>'request_id')::uuid; v_note:=trim(coalesce(p_data->>'note',''));
  if target is null or length(v_note)>1000 then raise exception 'Revisa tu mensaje.'; end if;
  select * into d from public.our_redemptions where id=target;
  if found then
   if d.member_id<>partner then raise exception 'Solicitud inválida.'; end if;
   return jsonb_build_object('message','Tu solicitud ya fue recibida.');
  end if;
  if p_action='redeem' then
   select * into w from public.our_rewards where id=(p_data->>'id')::uuid and active for share;
   if not found then raise exception 'Este vale ya no está disponible.'; end if;
   select coalesce(sum(delta),0) into bal from public.our_points where member_id=partner;
   if bal<w.cost then raise exception 'Aún faltan corazones para este vale.'; end if;
   t:=w.title; pts:=w.cost;
  else
   t:=trim(coalesce(p_data->>'title','')); pts:=0;
   if length(t) not between 1 and 120 then raise exception 'Escribe qué te gustaría pedir.'; end if;
  end if;
  insert into public.our_redemptions(id,member_id,reward_id,title,cost,note) values(target,partner,w.id,t,pts,v_note);
  if pts>0 then insert into public.our_points(member_id,event_kind,ref_id,title,delta) values(partner,'spent',target,t,-pts); end if;
  return jsonb_build_object('message','Tu pedido fue enviado con amor.');
 elsif p_action='review' then
  target:=(p_data->>'id')::uuid; st:=p_data->>'status'; v_note:=trim(coalesce(p_data->>'reply',''));
  select * into d from public.our_redemptions where id=target and member_id=partner for update;
  if not found or st is null or length(v_note)>1000 then raise exception 'Revisa la solicitud.'; end if;
  if d.status=st then return jsonb_build_object('message','La solicitud ya está actualizada.'); end if;
  if not ((d.status='pending' and st in ('approved','declined')) or (d.status='approved' and st in ('delivered','declined'))) then raise exception 'Este cambio de estado no está disponible.'; end if;
  update public.our_redemptions set status=st,reply=v_note where id=target;
  if st='declined' and d.cost>0 then insert into public.our_points(member_id,event_kind,ref_id,title,delta) values(partner,'refund',d.id,d.title,d.cost) on conflict do nothing; end if;
  return jsonb_build_object('message','Pedido actualizado.');
 else raise exception 'Acción desconocida.'; end if;
end $$;
revoke all on function public.our_game_state() from public,anon,authenticated;
revoke all on function public.our_game_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.our_game_state() to authenticated;
grant execute on function public.our_game_action(text,jsonb) to authenticated;
commit;
-- Nuestro 2027 V2.2 — propuestas mutuas y bandeja de novedades.
-- Aditiva y repetible; no elimina registros, cartas, fotos, juegos ni vales.
begin;
alter table public.entries add column if not exists updated_at timestamptz;
alter table public.entries add column if not exists updated_by uuid;
update public.entries set updated_at=created_at where updated_at is null;
alter table public.entries alter column updated_at set default now();
alter table public.entries alter column updated_at set not null;
alter table public.our_redemptions add column if not exists updated_at timestamptz;
update public.our_redemptions set updated_at=created_at where updated_at is null;
alter table public.our_redemptions alter column updated_at set default now();
alter table public.our_redemptions alter column updated_at set not null;

create or replace function public.our_guard_entry_update() returns trigger
language plpgsql set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if old.kind is distinct from new.kind or old.owner is distinct from new.owner or old.created_at is distinct from new.created_at then
  raise exception 'No se permite cambiar el tipo, propietario ni fecha de creación.';
 end if;
 if actor is not null and old.kind='proposal' then
  if public.our_role() is null then raise exception 'Acceso privado.'; end if;
  if actor=old.owner and old.status in ('pending','changes_requested','declined') and new.status='pending' and new.review_note='' then
   -- El autor prepara o reenvía su propia idea, sin autoaceptarla.
   null;
  elsif ((actor<>old.owner and old.status='pending' and new.status in ('confirmed','changes_requested','declined')) or
         (old.status='confirmed' and new.status in ('completed','cancelled'))) then
   if (to_jsonb(new)-array['status','review_note','updated_at','updated_by']) is distinct from (to_jsonb(old)-array['status','review_note','updated_at','updated_by']) then
    raise exception 'La respuesta no puede cambiar el contenido de la propuesta.';
   end if;
  else raise exception 'Esta respuesta no está disponible para tu cuenta.'; end if;
 end if;
 new.updated_at=now();new.updated_by=actor;
 return new;
end $$;
-- El trigger existente usa esta función; se reinstala de forma idempotente.
drop trigger if exists our_guard_entry_update on public.entries;
create trigger our_guard_entry_update before update on public.entries for each row execute function public.our_guard_entry_update();
create or replace function public.our_stamp_entry_insert() returns trigger language plpgsql set search_path='' as $$
begin
 if auth.uid() is not null then new.created_at=now();new.updated_at=now();new.updated_by=auth.uid(); end if;
 return new;
end $$;
drop trigger if exists our_stamp_entry_insert on public.entries;
create trigger our_stamp_entry_insert before insert on public.entries for each row execute function public.our_stamp_entry_insert();
create or replace function public.our_stamp_redemption() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now();return new;end $$;
drop trigger if exists our_stamp_redemption on public.our_redemptions;
create trigger our_stamp_redemption before update on public.our_redemptions for each row execute function public.our_stamp_redemption();

drop policy if exists our_entries_insert on public.entries;
create policy our_entries_insert on public.entries for insert to authenticated with check (
 owner=auth.uid() and (
 (kind='proposal' and public.our_role() in ('admin','partner') and status='pending' and review_note='' and shared and reveal_at is null and mode='full' and amount=0 and parent_id is null)
 or (kind<>'proposal' and (public.our_role()='admin' or
 (public.our_role()='partner' and kind in ('wish','memory','message','response','history') and shared and reveal_at is null and amount=0 and (kind<>'response' or public.our_visible_experience(parent_id)))))
 ));
drop policy if exists our_entries_update on public.entries;
create policy our_entries_update on public.entries for update to authenticated using (
 (kind='proposal' and public.our_role() in ('admin','partner') and ((owner=auth.uid() and status in ('pending','changes_requested','declined')) or (owner<>auth.uid() and status='pending') or status='confirmed'))
 or (kind<>'proposal' and (public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and kind in ('wish','memory','message','response','history'))))
) with check (
 (kind='proposal' and public.our_role() in ('admin','partner') and shared and reveal_at is null and amount=0 and mode='full' and parent_id is null)
 or (kind<>'proposal' and (public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and kind in ('wish','memory','message','response','history') and shared and reveal_at is null and amount=0 and (kind<>'response' or public.our_visible_experience(parent_id)))))
);
drop policy if exists our_entries_delete on public.entries;
create policy our_entries_delete on public.entries for delete to authenticated using (
 (kind='proposal' and public.our_role() in ('admin','partner') and owner=auth.uid() and status in ('pending','changes_requested','declined'))
 or (kind<>'proposal' and (public.our_role()='admin' or (public.our_role()='partner' and owner=auth.uid() and kind in ('wish','memory','message','response','history'))))
);

create table if not exists public.our_notification_reads (
 member_id uuid not null references public.members(id) on delete cascade,
 notice_key text not null check(length(notice_key) between 1 and 200),
 read_at timestamptz not null default now(), primary key(member_id,notice_key)
);
alter table public.our_notification_reads enable row level security;
revoke all on public.our_notification_reads from public,anon,authenticated;

-- Solo devuelve novedades visibles, nunca cuerpo de cartas futuras, respuestas correctas,
-- opciones de cajas ni preparativos privados. Los estados actuales sustituyen estados previos.
create or replace function public.our_notice_items()
returns table(id text,category text,title text,message text,at timestamptz,section text,target text)
language plpgsql stable security definer set search_path='' as $$
declare r text:=public.our_role(); u uuid:=auth.uid(); day_local date:=(now() at time zone 'America/La_Paz')::date;
begin
 if r is null then raise exception 'Acceso privado no autorizado.'; end if;
 return query
 with items as (
 select 'proposal:'||e.id||':'||e.status||':'||extract(epoch from e.updated_at)::text as nid,
 'proposal'::text as cat,
 case when e.status='pending' then 'Una nueva propuesta para ti' when e.status='confirmed' then '¡Una cita aceptada!' when e.status='changes_requested' then 'Una idea para cambiar el plan' when e.status='declined' then 'Respuesta a tu propuesta' when e.status='completed' then 'Un recuerdo más juntos' else 'Una cita cancelada' end as ttl,
 e.title as msg,e.updated_at as ts,'proposal'::text as sec,e.id::text as tgt
 from public.entries e where e.kind='proposal' and e.shared and
 ((e.status='pending' and e.owner<>u) or (e.status<>'pending' and (case when e.updated_by is null then e.owner=u else e.updated_by<>u end)))
 union all
 select 'entry:'||e.id||':'||extract(epoch from greatest(e.created_at,coalesce(e.reveal_at,e.created_at)))::text,
 case when e.kind='letter' and e.reveal_at is not null and extract(month from e.reveal_at at time zone 'America/La_Paz')=1 and extract(day from e.reveal_at at time zone 'America/La_Paz')=1 and (e.reveal_at at time zone 'America/La_Paz')::time='00:00'::time then 'celebration'
 when e.kind='letter' then 'letter' when e.kind='experience' then 'proposal' else 'message' end,
 case e.kind when 'letter' then case when e.reveal_at is not null and extract(month from e.reveal_at at time zone 'America/La_Paz')=1 and extract(day from e.reveal_at at time zone 'America/La_Paz')=1 and (e.reveal_at at time zone 'America/La_Paz')::time='00:00'::time then '¡Tu carta de Año Nuevo está lista!' else 'Una carta para ti' end when 'experience' then 'Un nuevo plan juntos' when 'gift' then 'Un detalle para ti' when 'response' then 'Respondieron a tu cita' when 'wish' then 'Un nuevo deseo' when 'memory' then 'Un nuevo recuerdo' else 'Un mensaje para ti' end,
 e.title,greatest(e.created_at,coalesce(e.reveal_at,e.created_at)),case when e.kind='response' then 'experience' else e.kind end,e.id::text
 from public.entries e where e.owner<>u and e.kind in ('letter','experience','gift','response','wish','memory','message') and e.shared and (e.reveal_at is null or e.reveal_at<=now())
 union all
 select 'sealed:'||e.id||':'||extract(epoch from e.reveal_at)::text,'letter','Una carta espera su momento','Se abrirá el '||to_char(e.reveal_at at time zone 'America/La_Paz','DD/MM/YYYY HH24:MI')||' (Bolivia)',e.created_at,'letter',''
 from public.entries e where r='partner' and e.kind='letter' and e.shared and e.reveal_at>now()
 union all
 select 'game:'||g.id||':'||extract(epoch from greatest(g.created_at,coalesce(g.available_at,g.created_at)))::text,'game',
 case g.kind when 'riddle' then '¡Un nuevo acertijo!' when 'quiz' then 'Una trivia para ti' when 'memory' then 'Adivina nuestro recuerdo' when 'wheel' then 'Una ruleta de planes' else 'Una caja sorpresa' end,
 g.title,greatest(g.created_at,coalesce(g.available_at,g.created_at)),'games',g.id::text
 from public.our_games g where r='partner' and g.active and (g.available_at is null or g.available_at<=now())
 union all
 select 'reward:'||w.id,'reward','Un nuevo vale para ti',w.title,w.created_at,'rewards',w.id::text from public.our_rewards w where r='partner' and w.active
 union all
 select 'order:'||d.id||':'||d.status||':'||extract(epoch from d.updated_at)::text,'reward',
 case d.status when 'pending' then 'Un pedido para ti' when 'approved' then '¡Tu pedido fue aceptado!' when 'delivered' then '¡Un detalle entregado!' else 'Tu pedido no está disponible' end,
 d.title||case when d.status='declined' and d.cost>0 then ' · Corazones devueltos' else '' end,d.updated_at,'requests',d.id::text
 from public.our_redemptions d where (r='admin' and d.status='pending') or (r='partner' and d.member_id=u and d.status<>'pending')
 union all
 select 'earned:'||p.id,'game','¡Ella completó un reto!',p.title||' · +'||p.delta||' corazones',p.created_at,'games',p.ref_id::text
 from public.our_points p where r='admin' and p.event_kind='earned'
 union all
 select 'newyear:'||extract(year from day_local)::text,'celebration','¡Feliz Año Nuevo, mi amor!','Un nuevo año para seguir creando recuerdos.',(date_trunc('year',day_local::timestamp) at time zone 'America/La_Paz'),'home',''
 where extract(month from day_local)=1 and extract(day from day_local)<=7
 union all
 select 'anniversary:'||to_char(day_local,'YYYY-MM'),'celebration','¡Feliz aniversario!','Un mes más de nuestra historia.',(day_local::timestamp at time zone 'America/La_Paz'),'home',''
 where extract(day from day_local)=least(29,extract(day from (date_trunc('month',day_local::timestamp)+interval '1 month - 1 day')))
 )
 select i.nid,i.cat,i.ttl,i.msg,i.ts,i.sec,i.tgt from items i order by i.ts desc,i.nid limit 200;
end $$;
create or replace function public.our_notifications() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(n)||jsonb_build_object('read',r.notice_key is not null) order by n.at desc,n.id),'[]'::jsonb)
 from public.our_notice_items() n left join public.our_notification_reads r on r.member_id=auth.uid() and r.notice_key=n.id
$$;
create or replace function public.our_read_notifications(p_ids text[]) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if public.our_role() is null then raise exception 'Acceso privado no autorizado.'; end if;
 if p_ids is null or cardinality(p_ids)>200 then raise exception 'Selecciona hasta 200 novedades.'; end if;
 insert into public.our_notification_reads(member_id,notice_key) select auth.uid(),n.id from public.our_notice_items() n where n.id=any(p_ids) on conflict do nothing;
 return public.our_notifications();
end $$;
revoke all on function public.our_notice_items() from public,anon,authenticated;
revoke all on function public.our_notifications() from public,anon,authenticated;
revoke all on function public.our_read_notifications(text[]) from public,anon,authenticated;
grant execute on function public.our_notifications() to authenticated;
grant execute on function public.our_read_notifications(text[]) to authenticated;
commit;
