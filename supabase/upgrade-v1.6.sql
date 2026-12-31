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
