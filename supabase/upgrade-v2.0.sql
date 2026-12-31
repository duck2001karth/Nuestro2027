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
