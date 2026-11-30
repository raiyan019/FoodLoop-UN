-- =====================================================================================
-- FoodLoop  |  Phase 3: real request & approval workflow
-- Run ONCE in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Requires the Phase 1 and Phase 2 migrations. Safe to re-run.
--
-- What this adds (no new tables):
--   1. donations.quantity_reserved   how much of a donation has been promised to approved requests.
--   2. A trigger that, when a request is approved / cancelled / collected, LOCKS the donation row,
--      checks there is enough left, updates the reserved amount and donation status, and writes the
--      notifications. Because it is a database trigger, every path (browser, API, SQL) obeys it.
--   3. A trigger that cancels open requests (and tells the receivers) when a donor cancels a donation.
--   4. create_request() / set_request_status(): friendly, explicit entry points. Both run with the
--      caller's own permissions (SECURITY INVOKER), so Row Level Security still applies to them.
--   5. The request insert policy now compares against what is LEFT, not the original total.
--   6. incoming_requests view: lets a donor see who asked (name + type only, never email/phone).
--   7. Realtime for the notifications table (each user only receives their own rows, via RLS).
--
-- Messages starting "foodloop:" are stable codes the app turns into friendly text.
-- =====================================================================================

begin;

-- -------------------------------------------------------------------------------------
-- 1. Reserved quantity
--    Browsers cannot write this column (no INSERT/UPDATE grant); only the triggers below do.
-- -------------------------------------------------------------------------------------
alter table public.donations
  add column if not exists quantity_reserved numeric(10, 2) not null default 0;

alter table public.donations drop constraint if exists donations_reserved_within_quantity;
alter table public.donations
  add constraint donations_reserved_within_quantity
  check (quantity_reserved >= 0 and quantity_reserved <= quantity);

create index if not exists requests_donation_status_idx on public.donation_requests (donation_id, status);

-- -------------------------------------------------------------------------------------
-- 2. Guards (replace the Phase 1 versions).
--    New: updates made from INSIDE another of our triggers (pg_trigger_depth() > 1) are trusted
--    system bookkeeping. A browser's own statement always runs at depth 1, so it stays restricted.
-- -------------------------------------------------------------------------------------
create or replace function public.guard_donation_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or pg_trigger_depth() > 1 then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.donor_id is distinct from old.donor_id
     or new.created_at is distinct from old.created_at
     or new.quantity_reserved is distinct from old.quantity_reserved then
    raise exception 'foodloop:invalid_change' using errcode = '42501';
  end if;

  -- Donors may cancel. Reserved / completed / expired are set by the request triggers.
  if new.status is distinct from old.status then
    if not (new.status = 'cancelled' and old.status in ('available', 'reserved')) then
      raise exception 'foodloop:invalid_change' using errcode = '42501';
    end if;
  end if;

  -- Once any quantity has been promised to an approved request, the amount and unit are fixed.
  if old.quantity_reserved > 0
     and (new.quantity is distinct from old.quantity or new.unit is distinct from old.unit) then
    raise exception 'foodloop:quantity_locked' using errcode = '42501';
  end if;

  -- Content edits are only allowed while the listing is still available.
  if old.status <> 'available'
     and (to_jsonb(new) - 'status' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'foodloop:not_editable' using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.guard_request_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is null or pg_trigger_depth() > 1 then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.donation_id is distinct from old.donation_id
     or new.receiver_id is distinct from old.receiver_id
     or new.requested_quantity is distinct from old.requested_quantity
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
    raise exception 'foodloop:invalid_change' using errcode = '42501';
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

  raise exception 'foodloop:invalid_transition' using errcode = '42501';
end;
$$;

-- -------------------------------------------------------------------------------------
-- 3. Notifications + donation bookkeeping, as database triggers (SECURITY DEFINER).
--    Browsers cannot insert notifications themselves; only these triggers do.
-- -------------------------------------------------------------------------------------
create or replace function public.notify_request_created()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_title text;
  v_donor uuid;
  v_unit  text;
  v_name  text;
begin
  select d.title, d.donor_id, d.unit into v_title, v_donor, v_unit
  from public.donations d where d.id = new.donation_id;

  select coalesce(nullif(btrim(p.organization_name), ''), p.full_name) into v_name
  from public.profiles p where p.id = new.receiver_id;

  insert into public.notifications (user_id, title, message, type, related_donation_id, related_request_id)
  values (
    v_donor,
    'New request',
    format('%s asked for %s %s of "%s".', v_name, trim_scale(new.requested_quantity), v_unit, v_title),
    'request_received', new.donation_id, new.id
  );
  return new;
end;
$$;

drop trigger if exists notify_request_created on public.donation_requests;
create trigger notify_request_created
  after insert on public.donation_requests
  for each row execute function public.notify_request_created();

create or replace function public.apply_request_status_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  d      public.donations%rowtype;
  v_name text;
begin
  -- Changes made BY the "donation cancelled" trigger (depth 2) are handled there.
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  -- Lock the donation row. Two approvals at the same moment queue up here, and the second one
  -- then sees the first one's reserved amount. This is what stops over-approval.
  select * into d from public.donations where id = new.donation_id for update;

  if new.status = 'approved' then
    if d.status <> 'available' then
      raise exception 'foodloop:donation_unavailable' using errcode = 'P0001';
    end if;
    if d.pickup_deadline <= now() then
      raise exception 'foodloop:donation_expired' using errcode = 'P0001';
    end if;
    if new.requested_quantity > d.quantity - d.quantity_reserved then
      raise exception 'foodloop:over_capacity' using errcode = 'P0001';
    end if;

    update public.donations set
      quantity_reserved = quantity_reserved + new.requested_quantity,
      status = case when quantity_reserved + new.requested_quantity >= quantity then 'reserved' else status end
    where id = d.id;

    insert into public.notifications (user_id, title, message, type, related_donation_id, related_request_id)
    values (new.receiver_id, 'Request approved',
            format('Your request for "%s" was approved. The pickup details are now available.', d.title),
            'request_approved', d.id, new.id);

  elsif new.status = 'rejected' then
    insert into public.notifications (user_id, title, message, type, related_donation_id, related_request_id)
    values (new.receiver_id, 'Request not accepted',
            format('Your request for "%s" was not accepted this time.', d.title),
            'request_rejected', d.id, new.id);

  elsif new.status = 'cancelled' then
    -- An approved request that is cancelled gives its quantity back.
    if old.status = 'approved' then
      update public.donations set
        quantity_reserved = greatest(0, quantity_reserved - new.requested_quantity),
        status = case when status = 'reserved' then 'available' else status end
      where id = d.id;
    end if;

    select coalesce(nullif(btrim(p.organization_name), ''), p.full_name) into v_name
    from public.profiles p where p.id = new.receiver_id;

    insert into public.notifications (user_id, title, message, type, related_donation_id, related_request_id)
    values (d.donor_id, 'Request cancelled',
            format('%s cancelled their request for "%s".', v_name, d.title),
            'request_cancelled', d.id, new.id);

  elsif new.status = 'collected' then
    -- Everything promised and every approved request collected => the donation is complete.
    if d.status = 'reserved'
       and d.quantity_reserved >= d.quantity
       and not exists (
         select 1 from public.donation_requests r
         where r.donation_id = d.id and r.status = 'approved'
       ) then
      update public.donations set status = 'completed' where id = d.id;
    end if;

    insert into public.notifications (user_id, title, message, type, related_donation_id, related_request_id)
    values (new.receiver_id, 'Pickup completed',
            format('Your pickup of "%s" was marked as collected. Thank you for rescuing this food.', d.title),
            'request_collected', d.id, new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists apply_request_status_change on public.donation_requests;
create trigger apply_request_status_change
  after update of status on public.donation_requests
  for each row when (old.status is distinct from new.status)
  execute function public.apply_request_status_change();

-- A cancelled donation closes its open requests and tells those receivers.
create or replace function public.on_donation_cancelled()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, title, message, type, related_donation_id, related_request_id)
  select r.receiver_id, 'Donation cancelled',
         format('"%s" was cancelled by the donor, so your request was closed.', new.title),
         'donation_cancelled', new.id, r.id
  from public.donation_requests r
  where r.donation_id = new.id and r.status in ('pending', 'approved');

  update public.donation_requests set status = 'cancelled'
  where donation_id = new.id and status in ('pending', 'approved');

  return new;
end;
$$;

drop trigger if exists on_donation_cancelled on public.donations;
create trigger on_donation_cancelled
  after update of status on public.donations
  for each row when (new.status = 'cancelled' and old.status is distinct from 'cancelled')
  execute function public.on_donation_cancelled();

revoke all on function public.guard_donation_update()        from public, anon, authenticated;
revoke all on function public.guard_request_update()         from public, anon, authenticated;
revoke all on function public.notify_request_created()       from public, anon, authenticated;
revoke all on function public.apply_request_status_change()  from public, anon, authenticated;
revoke all on function public.on_donation_cancelled()        from public, anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 4. The insert policy now checks what is LEFT (total minus already-approved quantity).
-- -------------------------------------------------------------------------------------
drop policy if exists "requests_insert_receiver" on public.donation_requests;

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
        and requested_quantity <= d.quantity - d.quantity_reserved
        and (
          d.receiver_preference = 'anyone'
          or (d.receiver_preference = 'organizations' and public.has_organization())
          or (d.receiver_preference = 'individuals' and not public.has_organization())
        )
    )
  );

-- -------------------------------------------------------------------------------------
-- 5. create_request / set_request_status
--    SECURITY INVOKER: they run as the signed-in user, so the table policies and the triggers above
--    apply in full. They only add clear error messages. Calling the tables directly is just as safe.
-- -------------------------------------------------------------------------------------
create or replace function public.create_request(
  p_donation_id uuid,
  p_quantity    numeric,
  p_message     text
)
returns public.donation_requests
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  d     public.donations%rowtype;
  v_row public.donation_requests;
begin
  if v_uid is null then
    raise exception 'foodloop:not_signed_in' using errcode = '42501';
  end if;
  if public.current_user_role() is distinct from 'receiver' then
    raise exception 'foodloop:not_receiver' using errcode = '42501';
  end if;

  -- Row Level Security decides what the caller can see; anything hidden looks like "not available".
  select * into d from public.donations where id = p_donation_id;
  if not found or d.status <> 'available' then
    raise exception 'foodloop:donation_unavailable' using errcode = 'P0001';
  end if;
  if d.donor_id = v_uid then
    raise exception 'foodloop:own_donation' using errcode = 'P0001';
  end if;
  if d.pickup_deadline <= now() then
    raise exception 'foodloop:donation_expired' using errcode = 'P0001';
  end if;
  if (d.receiver_preference = 'organizations' and not public.has_organization())
     or (d.receiver_preference = 'individuals' and public.has_organization()) then
    raise exception 'foodloop:preference_mismatch' using errcode = 'P0001';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'foodloop:invalid_quantity' using errcode = 'P0001';
  end if;
  if p_quantity > d.quantity - d.quantity_reserved then
    raise exception 'foodloop:over_quantity' using errcode = 'P0001';
  end if;

  insert into public.donation_requests (donation_id, receiver_id, requested_quantity, message)
  values (p_donation_id, v_uid, p_quantity, nullif(btrim(coalesce(p_message, '')), ''))
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.set_request_status(
  p_request_id uuid,
  p_status     text
)
returns public.donation_requests
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_row public.donation_requests;
begin
  if p_status not in ('approved', 'rejected', 'cancelled', 'collected') then
    raise exception 'foodloop:invalid_transition' using errcode = '22023';
  end if;

  -- Who may do what, and in which order, is enforced by the guard and status triggers.
  update public.donation_requests set status = p_status
  where id = p_request_id
  returning * into v_row;

  if not found then
    raise exception 'foodloop:not_found' using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

revoke all on function public.create_request(uuid, numeric, text)      from public, anon;
revoke all on function public.set_request_status(uuid, text)           from public, anon;
grant execute on function public.create_request(uuid, numeric, text)   to authenticated;
grant execute on function public.set_request_status(uuid, text)        to authenticated;

-- -------------------------------------------------------------------------------------
-- 6. Incoming requests for a donor: request + who asked (name and type ONLY).
--    "security definer" view so it may read the receiver's profile name, but the WHERE clause limits
--    every row to donations owned by the person asking. Never exposes email, phone or ids.
-- -------------------------------------------------------------------------------------
create or replace view public.incoming_requests
  with (security_invoker = false) as
  select
    r.id                  as request_id,
    r.donation_id,
    d.title               as donation_title,
    d.unit                as donation_unit,
    d.quantity            as donation_quantity,
    d.quantity_reserved   as donation_reserved,
    d.status              as donation_status,
    d.pickup_deadline,
    r.requested_quantity,
    r.message,
    r.status,
    r.created_at,
    r.updated_at,
    coalesce(nullif(btrim(p.organization_name), ''), p.full_name) as receiver_name,
    case when p.organization_name is not null then 'organisation' else 'individual' end as receiver_type
  from public.donation_requests r
  join public.donations d on d.id = r.donation_id
  join public.profiles  p on p.id = r.receiver_id
  where d.donor_id = (select auth.uid());

revoke all on public.incoming_requests from anon, authenticated;
grant select on public.incoming_requests to authenticated;

-- -------------------------------------------------------------------------------------
-- 7. Realtime for notifications. Row Level Security still applies: a user is only ever sent rows
--    where user_id is their own. If this publication does not exist the app simply refreshes on demand.
-- -------------------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
     ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

commit;

notify pgrst, 'reload schema';
