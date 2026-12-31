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
