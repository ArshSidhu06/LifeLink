create or replace function public.get_accepted_seeker_contact(p_request_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'name', p.full_name,
    'phone', p.phone,
    'city', p.city
  )
  from public.requests r
  join public.profiles p on p.id = r.seeker_id
  join public.donors d on d.user_id = (select auth.uid())
  where r.id = p_request_id
    and r.accepted_by = (select auth.uid())
    and r.status in ('accepted', 'fulfilled');
$$;

revoke all on function public.get_accepted_seeker_contact(uuid) from public;
grant execute on function public.get_accepted_seeker_contact(uuid) to authenticated;

create or replace view public.camp_directory
with (security_invoker = false)
as
select c.id, b.user_id, c.title, c.camp_date, c.place, count(r.donor_id)::integer as joined_count
from public.camps c
join public.blood_banks b on b.id = c.bank_id
left join public.camp_rsvps r on r.camp_id = c.id
group by c.id, b.user_id, c.title, c.camp_date, c.place;

drop policy if exists "Approved camp listings are public" on public.camps;
drop policy if exists "Camp listings are public" on public.camps;
create policy "Camp listings are public"
on public.camps for select to anon, authenticated
using (true);

do $$
begin
  begin
    alter publication supabase_realtime add table public.camps;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.requests;
  exception when duplicate_object then null;
  end;
end;
$$;
