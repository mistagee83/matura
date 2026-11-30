-- Matura: a feladattár előnézete megoldással (SPEC 11./27.). A tanár kiosztás nélkül is megnézheti egy feladat kulcsát
-- és a rávezető segítség magyarázatát. A task_keys tábla továbbra sem olvasható közvetlenül: csak ez a függvény adja ki,
-- egyszerre egy feladatét, és csak tanárnak. Új kitettséget nem jelent: az önálló gyakorlás (practice) fiók nélkül is
-- megmutatja bármely feladat megoldását a beküldés után.

create or replace function public.teacher_task_key(p_id text)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare me uuid := auth.uid(); result jsonb;
begin
  if me is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not exists (select 1 from public.teachers where id = me) then raise exception 'not_teacher' using errcode = '42501'; end if;
  select jsonb_build_object('key', k.task, 'explains', coalesce(h.explains, '{}'::jsonb))
    into result
    from public.task_keys k left join public.task_hints h on h.task_id = k.task_id
   where k.task_id = p_id;
  return result;
end $$;
revoke all on function public.teacher_task_key(text) from public, anon;
grant execute on function public.teacher_task_key(text) to authenticated;
