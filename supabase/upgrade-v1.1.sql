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
