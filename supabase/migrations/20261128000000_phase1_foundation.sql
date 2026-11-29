-- =====================================================================================
-- FoodLoop  |  Phase 1 foundation: schema, security (RLS), profile trigger
-- Run this ONCE in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is written to be safe to re-run if a previous run failed part-way.
--
-- Security model in one paragraph:
--   * Every table has Row Level Security (RLS) enabled and only narrow policies.
--   * The browser can never write the columns that matter (role, status, ids, timestamps):
--     column-level GRANTs block it, and triggers re-check status changes as a second layer.
--   * Exact pickup addresses live in their own table (donation_private_details) that only the
--     donor and a receiver with an APPROVED request can read. Public donation queries cannot
--     return an address because the column does not exist on the donations table.
--   * Admins and trusted backend work (notifications, impact records, status automation) use
--     the dashboard / service_role, never the browser.
-- =====================================================================================

begin;

-- -------------------------------------------------------------------------------------
-- 1. Shared helper: keep updated_at current
-- -------------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 2. Tables
-- -------------------------------------------------------------------------------------

create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  full_name         text not null check (char_length(btrim(full_name)) between 1 and 120),
  email             text not null,
  role              text not null default 'receiver' check (role in ('donor', 'receiver', 'admin')),
  organization_name text check (organization_name is null or char_length(btrim(organization_name)) between 1 and 160),
  phone             text check (phone is null or char_length(phone) <= 32),
  avatar_url        text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table if not exists public.donations (
  id                  uuid primary key default gen_random_uuid(),
  donor_id            uuid not null references public.profiles (id) on delete cascade,
  title               text not null check (char_length(btrim(title)) between 3 and 80),
  description         text not null check (char_length(btrim(description)) between 20 and 600),
  category            text not null check (category in ('prepared', 'bakery', 'produce', 'dairy', 'packaged', 'other')),
  quantity            numeric(10, 2) not null check (quantity > 0 and quantity <= 100000),
  unit                text not null check (unit in ('meals', 'boxes', 'pieces', 'kilograms', 'packs', 'litres')),
  image_url           text check (image_url is null or char_length(image_url) <= 500),
  public_area         text not null check (char_length(btrim(public_area)) between 2 and 60),
  pickup_date         date not null,
  pickup_deadline     timestamptz not null,
  storage_condition   text not null check (storage_condition in ('room', 'refrigerated', 'frozen')),
  allergens           text check (allergens is null or char_length(allergens) <= 200),
  pickup_instructions text check (pickup_instructions is null or char_length(pickup_instructions) <= 300),
  receiver_preference text not null default 'anyone' check (receiver_preference in ('anyone', 'individuals', 'organizations')),
  status              text not null default 'available' check (status in ('available', 'reserved', 'completed', 'expired', 'cancelled')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint donations_deadline_after_creation check (pickup_deadline > created_at)
);

create table if not exists public.donation_requests (
  id                 uuid primary key default gen_random_uuid(),
  donation_id        uuid not null references public.donations (id) on delete cascade,
  receiver_id        uuid not null references public.profiles (id) on delete cascade,
  requested_quantity numeric(10, 2) not null check (requested_quantity > 0),
  message            text check (message is null or char_length(message) <= 300),
  status             text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled', 'collected')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- Exact address and private notes. Deliberately NOT part of public.donations.
create table if not exists public.donation_private_details (
  donation_id                     uuid primary key references public.donations (id) on delete cascade,
  exact_pickup_address            text not null check (char_length(btrim(exact_pickup_address)) between 5 and 160),
  additional_private_instructions text check (additional_private_instructions is null or char_length(additional_private_instructions) <= 300),
  created_at                      timestamptz not null default now(),
  updated_at                      timestamptz not null default now()
);

create table if not exists public.notifications (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  title                text not null check (char_length(title) between 1 and 120),
  message              text not null check (char_length(message) between 1 and 500),
  type                 text not null check (type in (
                         'request_received', 'request_approved', 'request_rejected', 'request_cancelled',
                         'request_collected', 'donation_cancelled', 'donation_expired', 'system')),
  related_donation_id  uuid references public.donations (id) on delete set null,
  related_request_id   uuid references public.donation_requests (id) on delete set null,
  is_read              boolean not null default false,
  created_at           timestamptz not null default now()
);

create table if not exists public.impact_records (
  id                  uuid primary key default gen_random_uuid(),
  donation_id         uuid not null references public.donations (id) on delete cascade,
  donor_id            uuid not null references public.profiles (id) on delete cascade,
  receiver_id         uuid not null references public.profiles (id) on delete cascade,
  estimated_meals     integer not null check (estimated_meals >= 0),
  estimated_weight_kg numeric(10, 2) not null check (estimated_weight_kg >= 0),
  created_at          timestamptz not null default now(),
  unique (donation_id, receiver_id)
);

-- -------------------------------------------------------------------------------------
-- 3. Indexes
-- -------------------------------------------------------------------------------------
create index if not exists profiles_role_idx            on public.profiles (role);
create index if not exists donations_donor_idx          on public.donations (donor_id);
create index if not exists donations_listing_idx        on public.donations (status, pickup_deadline);
create index if not exists donations_category_idx       on public.donations (category);
create index if not exists donations_created_idx        on public.donations (created_at desc);
create index if not exists requests_donation_idx        on public.donation_requests (donation_id);
create index if not exists requests_receiver_idx        on public.donation_requests (receiver_id);
create index if not exists notifications_user_idx       on public.notifications (user_id, is_read, created_at desc);
create index if not exists impact_donation_idx          on public.impact_records (donation_id);
create index if not exists impact_donor_idx             on public.impact_records (donor_id);
create index if not exists impact_receiver_idx          on public.impact_records (receiver_id);

-- A receiver can have only one live (pending or approved) request per donation.
create unique index if not exists requests_one_live_per_receiver
  on public.donation_requests (donation_id, receiver_id)
  where status in ('pending', 'approved');

-- -------------------------------------------------------------------------------------
-- 4. updated_at triggers
-- -------------------------------------------------------------------------------------
drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.donations;
create trigger set_updated_at before update on public.donations
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.donation_requests;
create trigger set_updated_at before update on public.donation_requests
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.donation_private_details;
create trigger set_updated_at before update on public.donation_private_details
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------------------------------
-- 5. Security helper functions
--    SECURITY DEFINER lets policies ask "does this row belong to me?" without triggering the
--    other table's RLS, which would otherwise cause "infinite recursion in policy" errors.
--    They only ever answer about the CURRENT user (auth.uid()), never about someone else.
-- -------------------------------------------------------------------------------------
create or replace function public.current_user_role()
returns text
language sql stable security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = (select auth.uid());
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce((select p.role = 'admin' from public.profiles p where p.id = (select auth.uid())), false);
$$;

create or replace function public.has_organization()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce((select p.organization_name is not null from public.profiles p where p.id = (select auth.uid())), false);
$$;

create or replace function public.owns_donation(p_donation_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.donations d
    where d.id = p_donation_id and d.donor_id = (select auth.uid())
  );
$$;

create or replace function public.has_requested_donation(p_donation_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.donation_requests r
    where r.donation_id = p_donation_id and r.receiver_id = (select auth.uid())
  );
$$;

create or replace function public.has_approved_request(p_donation_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.donation_requests r
    where r.donation_id = p_donation_id
      and r.receiver_id = (select auth.uid())
      and r.status = 'approved'
  );
$$;

revoke all on function public.current_user_role()              from public, anon;
revoke all on function public.is_admin()                       from public, anon;
revoke all on function public.has_organization()               from public, anon;
revoke all on function public.owns_donation(uuid)              from public, anon;
revoke all on function public.has_requested_donation(uuid)     from public, anon;
revoke all on function public.has_approved_request(uuid)       from public, anon;
grant execute on function public.current_user_role()           to authenticated;
grant execute on function public.is_admin()                    to authenticated;
grant execute on function public.has_organization()            to authenticated;
grant execute on function public.owns_donation(uuid)           to authenticated;
grant execute on function public.has_requested_donation(uuid)  to authenticated;
grant execute on function public.has_approved_request(uuid)    to authenticated;

-- -------------------------------------------------------------------------------------
-- 6. Profile creation on signup (runs inside the database, not in the browser)
--    The signup form sends full_name / role / organization_name as metadata. Only 'donor' and
--    'receiver' are honoured. Anything else, including 'admin', becomes 'receiver'. Admins can
--    only be made from the dashboard (see supabase/README.md).
-- -------------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  requested_role text := lower(btrim(coalesce(new.raw_user_meta_data ->> 'role', '')));
begin
  insert into public.profiles (id, full_name, email, role, organization_name)
  values (
    new.id,
    left(coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'FoodLoop member'
    ), 120),
    coalesce(new.email, ''),
    case when requested_role in ('donor', 'receiver') then requested_role else 'receiver' end,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'organization_name', '')), 160), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in step when the user changes their login email.
create or replace function public.sync_profile_email()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

revoke all on function public.handle_new_user()     from public, anon, authenticated;
revoke all on function public.sync_profile_email()  from public, anon, authenticated;

-- Existing auth users (created before this migration) get a profile too.
insert into public.profiles (id, full_name, email, role)
select
  u.id,
  left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
                nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
                'FoodLoop member'), 120),
  coalesce(u.email, ''),
  'receiver'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- -------------------------------------------------------------------------------------
-- 7. Guard triggers: second line of defence behind column GRANTs.
--    They only restrict signed-in browser users. Calls with no user id (the SQL editor and
--    the service_role key) are not restricted, which is how admin work and backend jobs run.
-- -------------------------------------------------------------------------------------
create or replace function public.guard_profile_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.role is distinct from old.role
     or new.created_at is distinct from old.created_at then
    raise exception 'These profile fields cannot be changed.' using errcode = '42501';
  end if;

  -- Email may only change to match the real login email (done by sync_profile_email).
  if new.email is distinct from old.email
     and new.email is distinct from (select u.email from auth.users u where u.id = new.id) then
    raise exception 'The email address cannot be changed here.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.guard_donation_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.donor_id is distinct from old.donor_id
     or new.created_at is distinct from old.created_at then
    raise exception 'These donation fields cannot be changed.' using errcode = '42501';
  end if;

  -- Donors may cancel. Reserved / completed / expired are set by trusted backend processes.
  if new.status is distinct from old.status then
    if not (new.status = 'cancelled' and old.status in ('available', 'reserved')) then
      raise exception 'A donation can only be cancelled by its donor.' using errcode = '42501';
    end if;
  end if;

  -- Content edits are only allowed while the listing is still available.
  if old.status <> 'available'
     and (to_jsonb(new) - 'status' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'Only available donations can be edited.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_donation_update on public.donations;
create trigger guard_donation_update before update on public.donations
  for each row execute function public.guard_donation_update();

create or replace function public.guard_request_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is null then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.donation_id is distinct from old.donation_id
     or new.receiver_id is distinct from old.receiver_id
     or new.requested_quantity is distinct from old.requested_quantity
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the request status can be changed.' using errcode = '42501';
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  -- Donor of the donation: pending -> approved | rejected, approved -> collected
  if public.owns_donation(old.donation_id)
     and ((old.status = 'pending' and new.status in ('approved', 'rejected'))
          or (old.status = 'approved' and new.status = 'collected')) then
    return new;
  end if;

  -- Receiver who made the request: may cancel while pending or approved
  if old.receiver_id = actor
     and old.status in ('pending', 'approved')
     and new.status = 'cancelled' then
    return new;
  end if;

  raise exception 'That status change is not allowed.' using errcode = '42501';
end;
$$;

drop trigger if exists guard_request_update on public.donation_requests;
create trigger guard_request_update before update on public.donation_requests
  for each row execute function public.guard_request_update();

revoke all on function public.guard_profile_update()   from public, anon, authenticated;
revoke all on function public.guard_donation_update()  from public, anon, authenticated;
revoke all on function public.guard_request_update()   from public, anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 8. Table privileges (least privilege)
--    Supabase grants broad table access to anon/authenticated by default. Remove it, then give
--    back only what the app needs. RLS policies below decide WHICH rows; these decide WHICH
--    columns can be written at all.
-- -------------------------------------------------------------------------------------
revoke all on public.profiles, public.donations, public.donation_requests,
              public.donation_private_details, public.notifications, public.impact_records
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, organization_name, phone, avatar_url) on public.profiles to authenticated;

grant select on public.donations to authenticated;
grant insert (donor_id, title, description, category, quantity, unit, image_url, public_area,
              pickup_date, pickup_deadline, storage_condition, allergens, pickup_instructions,
              receiver_preference)
  on public.donations to authenticated;
grant update (title, description, category, quantity, unit, image_url, public_area, pickup_date,
              pickup_deadline, storage_condition, allergens, pickup_instructions,
              receiver_preference, status)
  on public.donations to authenticated;

grant select on public.donation_requests to authenticated;
grant insert (donation_id, receiver_id, requested_quantity, message) on public.donation_requests to authenticated;
grant update (status) on public.donation_requests to authenticated;

grant select on public.donation_private_details to authenticated;
grant insert (donation_id, exact_pickup_address, additional_private_instructions)
  on public.donation_private_details to authenticated;
grant update (exact_pickup_address, additional_private_instructions)
  on public.donation_private_details to authenticated;

grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

grant select on public.impact_records to authenticated;
-- No INSERT/UPDATE/DELETE on impact_records or notifications for browsers: backend only.

-- -------------------------------------------------------------------------------------
-- 9. Row Level Security
-- -------------------------------------------------------------------------------------
alter table public.profiles                 enable row level security;
alter table public.donations                enable row level security;
alter table public.donation_requests        enable row level security;
alter table public.donation_private_details enable row level security;
alter table public.notifications            enable row level security;
alter table public.impact_records           enable row level security;

-- ---- profiles ------------------------------------------------------------------------
drop policy if exists "profiles_select_own"   on public.profiles;
drop policy if exists "profiles_select_admin" on public.profiles;
drop policy if exists "profiles_update_own"   on public.profiles;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_select_admin" on public.profiles
  for select to authenticated
  using (public.is_admin());

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- No INSERT policy: profiles are created only by the signup trigger.
-- No DELETE policy: profiles are removed only when the auth user is deleted.

-- ---- donations -----------------------------------------------------------------------
drop policy if exists "donations_select_available" on public.donations;
drop policy if exists "donations_select_own"       on public.donations;
drop policy if exists "donations_select_requested" on public.donations;
drop policy if exists "donations_select_admin"     on public.donations;
drop policy if exists "donations_insert_donor"     on public.donations;
drop policy if exists "donations_update_own"       on public.donations;

create policy "donations_select_available" on public.donations
  for select to authenticated
  using (status = 'available' and pickup_deadline > now());

create policy "donations_select_own" on public.donations
  for select to authenticated
  using (donor_id = (select auth.uid()));

create policy "donations_select_requested" on public.donations
  for select to authenticated
  using (public.has_requested_donation(id));

create policy "donations_select_admin" on public.donations
  for select to authenticated
  using (public.is_admin());

create policy "donations_insert_donor" on public.donations
  for insert to authenticated
  with check (donor_id = (select auth.uid()) and public.current_user_role() = 'donor');

create policy "donations_update_own" on public.donations
  for update to authenticated
  using (donor_id = (select auth.uid()))
  with check (donor_id = (select auth.uid()));
-- No DELETE policy: donors cancel instead of deleting, so request history stays intact.

-- ---- donation_requests ---------------------------------------------------------------
drop policy if exists "requests_select_receiver" on public.donation_requests;
drop policy if exists "requests_select_donor"    on public.donation_requests;
drop policy if exists "requests_select_admin"    on public.donation_requests;
drop policy if exists "requests_insert_receiver" on public.donation_requests;
drop policy if exists "requests_update_receiver" on public.donation_requests;
drop policy if exists "requests_update_donor"    on public.donation_requests;

create policy "requests_select_receiver" on public.donation_requests
  for select to authenticated
  using (receiver_id = (select auth.uid()));

create policy "requests_select_donor" on public.donation_requests
  for select to authenticated
  using (public.owns_donation(donation_id));

create policy "requests_select_admin" on public.donation_requests
  for select to authenticated
  using (public.is_admin());

create policy "requests_insert_receiver" on public.donation_requests
  for insert to authenticated
  with check (
    receiver_id = (select auth.uid())
    and status = 'pending'
    and public.current_user_role() = 'receiver'
    and exists (
      select 1 from public.donations d
      where d.id = donation_id
        and d.status = 'available'
        and d.pickup_deadline > now()
        and d.donor_id <> (select auth.uid())
        and requested_quantity <= d.quantity
        and (
          d.receiver_preference = 'anyone'
          or (d.receiver_preference = 'organizations' and public.has_organization())
          or (d.receiver_preference = 'individuals' and not public.has_organization())
        )
    )
  );

create policy "requests_update_receiver" on public.donation_requests
  for update to authenticated
  using (receiver_id = (select auth.uid()))
  with check (receiver_id = (select auth.uid()));

create policy "requests_update_donor" on public.donation_requests
  for update to authenticated
  using (public.owns_donation(donation_id))
  with check (public.owns_donation(donation_id));
-- Status transitions (who may move what to what) are enforced by guard_request_update().

-- ---- donation_private_details --------------------------------------------------------
drop policy if exists "private_select_donor"    on public.donation_private_details;
drop policy if exists "private_select_approved" on public.donation_private_details;
drop policy if exists "private_select_admin"    on public.donation_private_details;
drop policy if exists "private_insert_donor"    on public.donation_private_details;
drop policy if exists "private_update_donor"    on public.donation_private_details;

create policy "private_select_donor" on public.donation_private_details
  for select to authenticated
  using (public.owns_donation(donation_id));

create policy "private_select_approved" on public.donation_private_details
  for select to authenticated
  using (public.has_approved_request(donation_id));

create policy "private_select_admin" on public.donation_private_details
  for select to authenticated
  using (public.is_admin());

create policy "private_insert_donor" on public.donation_private_details
  for insert to authenticated
  with check (public.owns_donation(donation_id));

create policy "private_update_donor" on public.donation_private_details
  for update to authenticated
  using (public.owns_donation(donation_id))
  with check (public.owns_donation(donation_id));

-- ---- notifications -------------------------------------------------------------------
drop policy if exists "notifications_select_own" on public.notifications;
drop policy if exists "notifications_update_own" on public.notifications;

create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
-- Notifications are created by trusted backend code only (no INSERT policy or grant).

-- ---- impact_records ------------------------------------------------------------------
drop policy if exists "impact_select_involved" on public.impact_records;
drop policy if exists "impact_select_admin"    on public.impact_records;

create policy "impact_select_involved" on public.impact_records
  for select to authenticated
  using (donor_id = (select auth.uid()) or receiver_id = (select auth.uid()));

create policy "impact_select_admin" on public.impact_records
  for select to authenticated
  using (public.is_admin());
-- Impact records are finalized by trusted backend code only (no INSERT/UPDATE/DELETE policy).

-- -------------------------------------------------------------------------------------
-- 10. Safe public view of donors (name + organisation only, never email or phone)
--     Lets Phase 2 show "Shared by Marlow & Rye Bakery" without opening up profiles.
--     Only donors who have at least one donation appear.
-- -------------------------------------------------------------------------------------
create or replace view public.public_donor_profiles
  with (security_invoker = false) as
  select p.id, p.full_name, p.organization_name, p.avatar_url
  from public.profiles p
  where p.role = 'donor'
    and exists (select 1 from public.donations d where d.donor_id = p.id);

revoke all on public.public_donor_profiles from anon, authenticated;
grant select on public.public_donor_profiles to authenticated;

commit;
