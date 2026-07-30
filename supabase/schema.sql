create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  full_name text not null default '',
  role text not null default 'seeker' check (role in ('seeker', 'donor', 'bank', 'admin')),
  city text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.donors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  last_donation_date date check (last_donation_date is null or last_donation_date <= current_date),
  is_available boolean not null default true,
  badges text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.blood_banks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null,
  address text not null default '',
  city text not null,
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.blood_batches (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.blood_banks (id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units integer not null check (units > 0),
  collected_on date not null,
  expires_on date not null,
  created_at timestamptz not null default now(),
  constraint blood_batches_expiry_after_collection check (expires_on > collected_on)
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid not null references public.profiles (id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units integer not null check (units > 0),
  city text not null,
  urgency text not null default 'normal' check (urgency in ('normal', 'urgent', 'critical')),
  status text not null default 'open' check (status in ('open', 'notified', 'accepted', 'fulfilled', 'expired')),
  target_type text not null check (target_type in ('donor', 'bank', 'broadcast')),
  target_id uuid references public.profiles (id) on delete cascade,
  accepted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint requests_target_consistency check (
    (target_type = 'broadcast' and target_id is null)
    or (target_type in ('donor', 'bank') and target_id is not null)
  )
);

create table if not exists public.request_timeline (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  status text not null check (status in ('open', 'notified', 'accepted', 'fulfilled', 'expired')),
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.camps (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.blood_banks (id) on delete cascade,
  title text not null,
  camp_date date not null,
  place text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.camp_rsvps (
  camp_id uuid not null references public.camps (id) on delete cascade,
  donor_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (camp_id, donor_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  request_id uuid references public.requests (id) on delete cascade,
  message text not null,
  read boolean not null default false,
  response_status text not null default 'pending' check (response_status in ('pending', 'accepted', 'ignored')),
  created_at timestamptz not null default now(),
  constraint notifications_user_request_unique unique (user_id, request_id)
);

create index if not exists profiles_city_idx on public.profiles (city);
create index if not exists donors_blood_group_idx on public.donors (blood_group);
create index if not exists donors_availability_idx on public.donors (is_available);
create index if not exists blood_banks_city_idx on public.blood_banks (city);
create index if not exists blood_banks_approval_idx on public.blood_banks (approved);
create index if not exists blood_batches_group_idx on public.blood_batches (blood_group);
create index if not exists blood_batches_bank_expiry_idx on public.blood_batches (bank_id, expires_on);
create index if not exists requests_blood_group_idx on public.requests (blood_group);
create index if not exists requests_city_status_idx on public.requests (city, status);
create index if not exists requests_seeker_created_idx on public.requests (seeker_id, created_at desc);
create index if not exists request_timeline_request_created_idx on public.request_timeline (request_id, created_at);
create index if not exists camps_date_idx on public.camps (camp_date);
create index if not exists notifications_user_read_created_idx on public.notifications (user_id, read, created_at desc);
create index if not exists notifications_request_response_idx on public.notifications (request_id, response_status);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_donor_compatible(p_donor_group text, p_recipient_group text)
returns boolean
language sql
immutable
as $$
  select case p_recipient_group
    when 'A+' then p_donor_group in ('A+', 'A-', 'O+', 'O-')
    when 'A-' then p_donor_group in ('A-', 'O-')
    when 'B+' then p_donor_group in ('B+', 'B-', 'O+', 'O-')
    when 'B-' then p_donor_group in ('B-', 'O-')
    when 'AB+' then p_donor_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
    when 'AB-' then p_donor_group in ('A-', 'B-', 'AB-', 'O-')
    when 'O+' then p_donor_group in ('O+', 'O-')
    when 'O-' then p_donor_group = 'O-'
    else false
  end;
$$;

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role
    and not public.is_admin()
    and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Only an administrator can change a profile role.';
  end if;
  return new;
end;
$$;

create or replace function public.protect_bank_approval()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.approved is distinct from old.approved
    and not public.is_admin()
    and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Only an administrator can change bank approval.';
  end if;
  return new;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_protect_role
before update of role on public.profiles
for each row execute function public.protect_profile_role();

create trigger blood_banks_protect_approval
before update of approved on public.blood_banks
for each row execute function public.protect_bank_approval();

create trigger requests_touch_updated_at
before update on public.requests
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  account_role text;
begin
  account_role := case
    when new.raw_user_meta_data ->> 'role' in ('donor', 'bank') then new.raw_user_meta_data ->> 'role'
    else 'seeker'
  end;

  insert into public.profiles (id, email, full_name, city, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    new.raw_user_meta_data ->> 'phone',
    account_role
  );

  if account_role = 'donor' then
    insert into public.donors (user_id, blood_group)
    values (new.id, new.raw_user_meta_data ->> 'blood_group');
  elsif account_role = 'bank' then
    insert into public.blood_banks (user_id, name, address, city)
    values (
      new.id,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'bank_name'), ''), new.raw_user_meta_data ->> 'full_name'),
      coalesce(new.raw_user_meta_data ->> 'address', ''),
      coalesce(new.raw_user_meta_data ->> 'city', '')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.request_is_visible(p_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.requests r
    where r.id = p_request_id
      and (
        r.seeker_id = (select auth.uid())
        or r.accepted_by = (select auth.uid())
        or public.is_admin()
        or (r.target_type = 'bank' and r.target_id = (select auth.uid()))
        or exists (
          select 1 from public.notifications n
          where n.request_id = r.id and n.user_id = (select auth.uid())
        )
      )
  );
$$;

create or replace function public.valid_request_transition(p_old text, p_new text)
returns boolean
language sql
immutable
as $$
  select (p_old = 'open' and p_new in ('notified', 'expired'))
      or (p_old = 'notified' and p_new in ('accepted', 'expired'))
      or (p_old = 'accepted' and p_new = 'fulfilled');
$$;

create or replace function public.validate_request_transition()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    if new.seeker_id is distinct from old.seeker_id
      or new.blood_group is distinct from old.blood_group
      or new.units is distinct from old.units
      or new.city is distinct from old.city
      or new.urgency is distinct from old.urgency
      or new.target_type is distinct from old.target_type
      or new.target_id is distinct from old.target_id then
      raise exception 'Request details cannot be changed after submission.';
    end if;
    if new.status is distinct from old.status
      and not public.valid_request_transition(old.status, new.status) then
      raise exception 'Invalid request status transition: % to %.', old.status, new.status;
    end if;
  end if;
  return new;
end;
$$;

create trigger requests_validate_transition
before update on public.requests
for each row execute function public.validate_request_transition();

create or replace function public.record_request_timeline()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_timeline (request_id, status, message)
    values (new.id, new.status, 'Request created');
  elsif new.status is distinct from old.status then
    insert into public.request_timeline (request_id, status, message)
    values (new.id, new.status, 'Request status changed to ' || initcap(new.status));
  end if;
  return new;
end;
$$;

create trigger requests_record_timeline
after insert or update of status on public.requests
for each row execute function public.record_request_timeline();

create or replace function public.notify_request_recipients()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inserted_count integer := 0;
begin
  if new.target_type in ('bank', 'donor') then
    insert into public.notifications (user_id, request_id, message)
    values (
      new.target_id,
      new.id,
      'New ' || new.urgency || ' ' || new.blood_group || ' blood request in ' || new.city
    )
    on conflict (user_id, request_id) do nothing;
    get diagnostics inserted_count = row_count;
  end if;

  if new.urgency = 'critical' then
    insert into public.notifications (user_id, request_id, message)
    select p.id, new.id,
      'Critical ' || new.blood_group || ' blood request in ' || new.city
    from public.donors d
    join public.profiles p on p.id = d.user_id
    where d.is_available
      and lower(p.city) = lower(new.city)
      and public.is_donor_compatible(d.blood_group, new.blood_group)
      and (d.last_donation_date is null or d.last_donation_date <= current_date - 90)
    on conflict (user_id, request_id) do nothing;
    get diagnostics inserted_count = row_count;
  end if;

  if exists (select 1 from public.notifications where request_id = new.id) then
    update public.requests set status = 'notified'
    where id = new.id and status = 'open';
  end if;
  return new;
end;
$$;

create trigger requests_notify_recipients
after insert on public.requests
for each row execute function public.notify_request_recipients();

create or replace function public.create_blood_request(
  p_blood_group text,
  p_units integer,
  p_city text,
  p_urgency text,
  p_target_type text,
  p_target_id uuid default null
)
returns public.requests
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_request public.requests;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to create a request.';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'seeker'
  ) then
    raise exception 'Only seekers can create blood requests.';
  end if;
  if p_units is null or p_units <= 0 then
    raise exception 'Requested units must be greater than zero.';
  end if;
  if p_target_type not in ('donor', 'bank', 'broadcast')
    or (p_target_type = 'broadcast' and p_target_id is not null)
    or (p_target_type in ('donor', 'bank') and p_target_id is null) then
    raise exception 'A valid request target is required.';
  end if;
  if p_target_type = 'donor' and not exists (
    select 1 from public.donors d
    join public.profiles p on p.id = d.user_id
    where d.user_id = p_target_id and d.is_available
      and lower(p.city) = lower(p_city)
      and public.is_donor_compatible(d.blood_group, p_blood_group)
      and (d.last_donation_date is null or d.last_donation_date <= current_date - 90)
  ) then
    raise exception 'The selected donor is not eligible for this request.';
  end if;
  if p_target_type = 'bank' and not exists (
    select 1
    from public.blood_banks b
    join public.blood_batches bb on bb.bank_id = b.id
    where b.user_id = p_target_id and b.approved
      and lower(b.city) = lower(p_city)
      and public.is_donor_compatible(bb.blood_group, p_blood_group)
      and bb.units > 0 and bb.expires_on >= current_date
  ) then
    raise exception 'The selected bank has no matching available stock.';
  end if;

  insert into public.requests (
    seeker_id, blood_group, units, city, urgency, target_type, target_id
  ) values (
    auth.uid(), p_blood_group, p_units, trim(p_city), p_urgency, p_target_type, p_target_id
  )
  returning * into new_request;
  return new_request;
end;
$$;

create or replace function public.accept_blood_request(p_request_id uuid)
returns public.requests
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_request public.requests;
  is_bank boolean;
begin
  select * into current_request from public.requests where id = p_request_id for update;
  if not found or current_request.status <> 'notified' then
    raise exception 'This request is no longer available to accept.';
  end if;
  if current_request.accepted_by is not null then
    raise exception 'This request has already been accepted.';
  end if;

  select exists (
    select 1 from public.blood_banks b
    where b.user_id = auth.uid() and b.approved
      and current_request.target_type = 'bank' and current_request.target_id = auth.uid()
  ) into is_bank;

  if not is_bank then
    if not exists (
      select 1 from public.notifications n
      where n.request_id = p_request_id and n.user_id = auth.uid()
        and n.response_status = 'pending'
    ) then
      raise exception 'You are not an eligible recipient for this request.';
    end if;
    if not exists (
      select 1 from public.donors d
      join public.profiles p on p.id = d.user_id
      where d.user_id = auth.uid() and d.is_available
        and lower(p.city) = lower(current_request.city)
        and public.is_donor_compatible(d.blood_group, current_request.blood_group)
        and (d.last_donation_date is null or d.last_donation_date <= current_date - 90)
    ) then
      raise exception 'You are not currently eligible to donate.';
    end if;
  end if;

  update public.requests
  set status = 'accepted', accepted_by = auth.uid()
  where id = p_request_id
  returning * into current_request;

  update public.notifications
  set response_status = 'accepted', read = true
  where request_id = p_request_id and user_id = auth.uid();
  return current_request;
end;
$$;

create or replace function public.complete_blood_request(p_request_id uuid)
returns public.requests
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_request public.requests;
begin
  update public.requests
  set status = 'fulfilled'
  where id = p_request_id
    and status = 'accepted'
    and (seeker_id = auth.uid() or accepted_by = auth.uid())
  returning * into current_request;
  if not found then
    raise exception 'Only the seeker or accepted recipient can fulfill an accepted request.';
  end if;
  return current_request;
end;
$$;

create or replace function public.respond_to_notification(p_notification_id uuid, p_response text)
returns public.notifications
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_notification public.notifications;
begin
  if p_response <> 'ignored' then
    raise exception 'Unsupported notification response.';
  end if;
  update public.notifications
  set response_status = 'ignored', read = true
  where id = p_notification_id and user_id = auth.uid()
    and response_status = 'pending'
  returning * into updated_notification;
  if not found then
    raise exception 'Notification is unavailable or has already been handled.';
  end if;
  return updated_notification;
end;
$$;

create or replace function public.admin_remove_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators can remove users.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Administrators cannot remove their own account.';
  end if;
  delete from auth.users where id = p_user_id;
  if not found then
    raise exception 'User account was not found.';
  end if;
end;
$$;

create or replace function public.get_admin_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required for analytics.';
  end if;

  return jsonb_build_object(
    'stock_by_group', (
      select coalesce(jsonb_agg(jsonb_build_object('group', stock.blood_group, 'units', stock.units) order by stock.blood_group), '[]'::jsonb)
      from (
        select group_rows.blood_group, coalesce(sum(bb.units), 0)::integer as units
        from unnest(array['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) as group_rows(blood_group)
        left join public.blood_batches bb
          on bb.blood_group = group_rows.blood_group and bb.expires_on >= current_date
        left join public.blood_banks b
          on b.id = bb.bank_id and b.approved
        where bb.id is null or b.id is not null
        group by group_rows.blood_group
      ) stock
    ),
    'request_status', (
      select coalesce(jsonb_agg(jsonb_build_object('name', statuses.status, 'value', coalesce(request_counts.total, 0)) order by statuses.status), '[]'::jsonb)
      from (
        values ('open'), ('notified'), ('accepted'), ('fulfilled'), ('expired')
      ) statuses(status)
      left join (
        select status, count(*)::integer as total
        from public.requests
        group by status
      ) request_counts on request_counts.status = statuses.status
    ),
    'requests_by_month', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'month', to_char(month_counts.month_start, 'Mon YYYY'),
        'requests', month_counts.total
      ) order by month_counts.month_start), '[]'::jsonb)
      from (
        select months.month_start, count(r.id)::integer as total
        from generate_series(
          date_trunc('month', current_date) - interval '11 months',
          date_trunc('month', current_date),
          interval '1 month'
        ) as months(month_start)
        left join public.requests r
          on r.created_at >= months.month_start
          and r.created_at < months.month_start + interval '1 month'
        group by months.month_start
      ) month_counts
    ),
    'demand_vs_supply', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'group', group_rows.blood_group,
        'requested_units', coalesce((
          select sum(r.units)::integer
          from public.requests r
          where r.blood_group = group_rows.blood_group
            and r.created_at >= now() - interval '12 months'
            and r.status <> 'expired'
        ), 0),
        'available_units', coalesce((
          select sum(bb.units)::integer
          from public.blood_batches bb
          join public.blood_banks b on b.id = bb.bank_id and b.approved
          where bb.blood_group = group_rows.blood_group and bb.expires_on >= current_date
        ), 0)
      ) order by group_rows.blood_group), '[]'::jsonb)
      from unnest(array['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) as group_rows(blood_group)
    )
  );
end;
$$;

create or replace function public.get_accepted_donor_phone(p_request_id uuid)
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.phone
  from public.requests r
  join public.donors d on d.user_id = r.accepted_by
  join public.profiles p on p.id = d.user_id
  where r.id = p_request_id
    and r.seeker_id = (select auth.uid())
    and r.status in ('accepted', 'fulfilled');
$$;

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

create or replace function public.expire_stale_requests()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  expired_count integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.';
  end if;
  update public.requests
  set status = 'expired'
  where status in ('open', 'notified')
    and created_at < now() - interval '72 hours';
  get diagnostics expired_count = row_count;
  return expired_count;
end;
$$;

create or replace view public.donor_directory
with (security_invoker = false)
as
select
  d.id,
  d.user_id,
  p.full_name as name,
  p.city,
  d.blood_group,
  d.last_donation_date,
  d.is_available,
  d.badges,
  case
    when count(n.id) filter (where n.response_status in ('accepted', 'ignored')) = 0 then 50
    else round(
      100.0 * count(n.id) filter (where n.response_status = 'accepted')
      / count(n.id) filter (where n.response_status in ('accepted', 'ignored'))
    )::integer
  end as response_rate
from public.donors d
join public.profiles p on p.id = d.user_id
left join public.notifications n on n.user_id = d.user_id
group by d.id, d.user_id, p.full_name, p.city, d.blood_group,
  d.last_donation_date, d.is_available, d.badges;

create or replace view public.bank_directory
with (security_invoker = false)
as
select b.id, b.user_id, b.name, b.address, b.city, b.lat, b.lng, b.approved, p.phone
from public.blood_banks b
join public.profiles p on p.id = b.user_id
where b.approved or b.user_id = (select auth.uid()) or public.is_admin();

create or replace view public.camp_directory
with (security_invoker = false)
as
select c.id, b.user_id, c.title, c.camp_date, c.place, count(r.donor_id)::integer as joined_count
from public.camps c
join public.blood_banks b on b.id = c.bank_id
left join public.camp_rsvps r on r.camp_id = c.id
group by c.id, b.user_id, c.title, c.camp_date, c.place;

alter table public.profiles enable row level security;
alter table public.donors enable row level security;
alter table public.blood_banks enable row level security;
alter table public.blood_batches enable row level security;
alter table public.requests enable row level security;
alter table public.request_timeline enable row level security;
alter table public.camps enable row level security;
alter table public.camp_rsvps enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles are visible to their owner and admins"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_admin());

create policy "Users can create only non-admin profiles"
on public.profiles for insert to authenticated
with check (id = (select auth.uid()) and role in ('seeker', 'donor', 'bank'));

create policy "Users can update their own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()) or public.is_admin())
with check (id = (select auth.uid()) or public.is_admin());

create policy "Admins can delete profiles"
on public.profiles for delete to authenticated
using (public.is_admin());

create policy "Donor records are available to directory views"
on public.donors for select to anon, authenticated
using (true);

create policy "Donors can insert their own record"
on public.donors for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = user_id and p.role = 'donor')
);

create policy "Donors can update their own record"
on public.donors for update to authenticated
using (user_id = (select auth.uid()) or public.is_admin())
with check (user_id = (select auth.uid()) or public.is_admin());

create policy "Admins can delete donor records"
on public.donors for delete to authenticated
using (public.is_admin());

create policy "Approved banks and owners can read bank records"
on public.blood_banks for select to anon, authenticated
using (approved or user_id = (select auth.uid()) or public.is_admin());

create policy "Bank users can create their own bank record"
on public.blood_banks for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = user_id and p.role = 'bank')
);

create policy "Bank owners and admins can update bank records"
on public.blood_banks for update to authenticated
using (user_id = (select auth.uid()) or public.is_admin())
with check (user_id = (select auth.uid()) or public.is_admin());

create policy "Admins can delete bank records"
on public.blood_banks for delete to authenticated
using (public.is_admin());

create policy "Visible banks expose their batches"
on public.blood_batches for select to anon, authenticated
using (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.approved or b.user_id = (select auth.uid()) or public.is_admin())
  )
);

create policy "Bank owners can add batches"
on public.blood_batches for insert to authenticated
with check (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and b.user_id = (select auth.uid())
  )
);

create policy "Bank owners and admins can update batches"
on public.blood_batches for update to authenticated
using (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.user_id = (select auth.uid()) or public.is_admin())
  )
)
with check (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.user_id = (select auth.uid()) or public.is_admin())
  )
);

create policy "Bank owners and admins can delete batches"
on public.blood_batches for delete to authenticated
using (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.user_id = (select auth.uid()) or public.is_admin())
  )
);

create policy "Users can read only requests visible to them"
on public.requests for select to authenticated
using (public.request_is_visible(id));

create policy "Seekers can create their own requests"
on public.requests for insert to authenticated
with check (
  seeker_id = (select auth.uid())
  and status = 'open'
  and exists (select 1 from public.profiles p where p.id = seeker_id and p.role = 'seeker')
);

create policy "Visible request timelines can be read"
on public.request_timeline for select to authenticated
using (public.request_is_visible(request_id));

drop policy if exists "Approved camp listings are public" on public.camps;
create policy "Camp listings are public"
on public.camps for select to anon, authenticated
using (true);

create policy "Bank owners can create camps"
on public.camps for insert to authenticated
with check (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and b.user_id = (select auth.uid())
  )
);

create policy "Bank owners and admins can update camps"
on public.camps for update to authenticated
using (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.user_id = (select auth.uid()) or public.is_admin())
  )
)
with check (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.user_id = (select auth.uid()) or public.is_admin())
  )
);

create policy "Bank owners and admins can delete camps"
on public.camps for delete to authenticated
using (
  exists (
    select 1 from public.blood_banks b
    where b.id = bank_id and (b.user_id = (select auth.uid()) or public.is_admin())
  )
);

create policy "RSVPs are visible to the donor, camp owner and admins"
on public.camp_rsvps for select to authenticated
using (
  donor_id = (select auth.uid())
  or public.is_admin()
  or exists (
    select 1 from public.camps c
    join public.blood_banks b on b.id = c.bank_id
    where c.id = camp_id and b.user_id = (select auth.uid())
  )
);

create policy "Donors can RSVP for themselves"
on public.camp_rsvps for insert to authenticated
with check (
  donor_id = (select auth.uid())
  and exists (select 1 from public.donors d where d.user_id = donor_id)
);

create policy "Donors can cancel their RSVP and admins can remove RSVPs"
on public.camp_rsvps for delete to authenticated
using (donor_id = (select auth.uid()) or public.is_admin());

create policy "Users can read their own notifications"
on public.notifications for select to authenticated
using (user_id = (select auth.uid()) or public.is_admin());

create policy "Users can mark their own notifications read"
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Admins can delete notifications"
on public.notifications for delete to authenticated
using (public.is_admin());

grant select on public.donor_directory, public.bank_directory, public.camp_directory
to anon, authenticated;
grant select on public.blood_batches to anon;
grant select on public.requests to authenticated;
grant select on public.request_timeline to authenticated;
grant select, insert, update, delete on public.camp_rsvps to authenticated;
grant select, insert, update, delete on public.blood_batches to authenticated;
grant select, insert, update, delete on public.camps to authenticated;
grant select, insert, update, delete on public.blood_banks to authenticated;
grant select, insert, update, delete on public.donors to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

revoke all on function public.get_accepted_donor_phone(uuid) from public;
grant execute on function public.get_accepted_donor_phone(uuid) to authenticated;
revoke all on function public.get_accepted_seeker_contact(uuid) from public;
grant execute on function public.get_accepted_seeker_contact(uuid) to authenticated;
revoke all on function public.create_blood_request(text, integer, text, text, text, uuid) from public;
grant execute on function public.create_blood_request(text, integer, text, text, text, uuid) to authenticated;
revoke all on function public.accept_blood_request(uuid) from public;
grant execute on function public.accept_blood_request(uuid) to authenticated;
revoke all on function public.complete_blood_request(uuid) from public;
grant execute on function public.complete_blood_request(uuid) to authenticated;
revoke all on function public.respond_to_notification(uuid, text) from public;
grant execute on function public.respond_to_notification(uuid, text) to authenticated;
revoke all on function public.admin_remove_user(uuid) from public;
grant execute on function public.admin_remove_user(uuid) to authenticated;
revoke all on function public.get_admin_analytics() from public;
grant execute on function public.get_admin_analytics() to authenticated;
revoke all on function public.expire_stale_requests() from public;
grant execute on function public.expire_stale_requests() to authenticated;

do $$
begin
  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then null;
  end;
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
