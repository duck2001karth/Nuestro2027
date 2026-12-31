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
