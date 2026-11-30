-- =====================================================================================
-- FoodLoop  |  RLS verification script
-- Run AFTER the migration: Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- What it does: creates throw-away test users (emails ending @rls-test.foodloop.invalid),
-- then, for each user, tries actions that SHOULD work and actions that SHOULD be blocked,
-- exactly as the browser would (role "authenticated" or "anon" plus a user id).
-- It reports PASS / FAIL for every check (failures are listed first) and deletes all of its
-- own test data at the end. It never touches real users.
--
-- Safe to re-run. If the result grid is empty or the script errors, nothing was verified.
-- =====================================================================================

-- 0. remove leftovers from an earlier run
delete from auth.users where email like '%@rls-test.foodloop.invalid';

-- 1. temporary helpers (session-only; they disappear when the script ends)
create temp table _rls_results (
  n          serial,
  area       text,
  check_name text,
  passed     boolean,
  detail     text
);

create or replace function pg_temp.become(uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    case when uid is null then json_build_object('role', 'anon')::text
         else json_build_object('sub', uid::text, 'role', 'authenticated')::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  execute case when uid is null then 'set local role anon' else 'set local role authenticated' end;
end $f$;

-- Runs a statement as a user (uid null = anonymous visitor). Returns 'ok:<rows>' or 'err:<sqlstate>'.
create or replace function pg_temp.try_as(uid uuid, stmt text) returns text language plpgsql as $f$
declare n bigint; result text;
begin
  perform pg_temp.become(uid);
  begin
    execute stmt;
    get diagnostics n = row_count;
    result := 'ok:' || n;
  exception when others then
    result := 'err:' || sqlstate;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  return result;
end $f$;

-- Counts rows a query returns for a user. -1 means the query itself was refused (e.g. permission denied).
create or replace function pg_temp.rows_as(uid uuid, q text) returns bigint language plpgsql as $f$
declare n bigint;
begin
  perform pg_temp.become(uid);
  begin
    execute 'select count(*) from (' || q || ') s' into n;
  exception when others then
    n := -1;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  return n;
end $f$;

create or replace function pg_temp.expect(p_area text, p_name text, ok boolean, p_detail text default '')
returns void language plpgsql as $f$
begin
  insert into _rls_results (area, check_name, passed, detail) values (p_area, p_name, coalesce(ok, false), p_detail);
end $f$;

-- expect_as: run a statement as a user and compare the outcome ('ok:1', 'ok:0', 'err:42501' ...; % allowed)
create or replace function pg_temp.expect_as(p_area text, p_name text, uid uuid, stmt text, expected text)
returns void language plpgsql as $f$
declare r text;
begin
  r := pg_temp.try_as(uid, stmt);
  perform pg_temp.expect(p_area, p_name, r like expected, 'expected ' || expected || ', got ' || r);
end $f$;

create or replace function pg_temp.expect_rows(p_area text, p_name text, uid uuid, q text, expected bigint)
returns void language plpgsql as $f$
declare n bigint;
begin
  n := pg_temp.rows_as(uid, q);
  perform pg_temp.expect(p_area, p_name, n = expected, 'expected ' || expected || ' rows, got ' || n);
end $f$;

-- 2. the checks
do $test$
declare
  donor_a uuid := '10000000-0000-0000-0000-00000000000a';
  donor_b uuid := '10000000-0000-0000-0000-00000000000b';
  recv_r  uuid := '20000000-0000-0000-0000-00000000000c';  -- individual receiver
  recv_o  uuid := '20000000-0000-0000-0000-00000000000d';  -- organisation receiver
  recv_s  uuid := '20000000-0000-0000-0000-00000000000e';  -- bystander receiver
  admin_x uuid := '30000000-0000-0000-0000-00000000000f';
  sneaky  uuid := '40000000-0000-0000-0000-000000000001';  -- tries to sign up as admin
  junk    uuid := '40000000-0000-0000-0000-000000000002';  -- sends a nonsense role
  don1 uuid; don2 uuid; don_org uuid; don_exp uuid; req1 uuid;
  base text;
  n bigint;
  r text;
begin
  -- ---- test users (the signup trigger must create their profiles) ----
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
   (donor_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'donor-a@rls-test.foodloop.invalid', '{"full_name":"Test Donor A","role":"donor"}', now(), now()),
   (donor_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'donor-b@rls-test.foodloop.invalid', '{"full_name":"Test Donor B","role":"donor"}', now(), now()),
   (recv_r,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recv-r@rls-test.foodloop.invalid',  '{"full_name":"Test Receiver R","role":"receiver"}', now(), now()),
   (recv_o,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recv-o@rls-test.foodloop.invalid',  '{"full_name":"Test Receiver O","role":"receiver","organization_name":"Test Community Kitchen"}', now(), now()),
   (recv_s,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recv-s@rls-test.foodloop.invalid',  '{"full_name":"Test Receiver S","role":"receiver"}', now(), now()),
   (admin_x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin-x@rls-test.foodloop.invalid', '{"full_name":"Test Admin X","role":"receiver"}', now(), now()),
   (sneaky,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sneaky@rls-test.foodloop.invalid',  '{"full_name":"Sneaky","role":"admin"}', now(), now()),
   (junk,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'junk@rls-test.foodloop.invalid',    '{"full_name":"Junk","role":"banana"}', now(), now());
  -- admins can only be made server-side; do it here as the SQL editor (no user id) would
  update public.profiles set role = 'admin' where id = admin_x;

  -- ================= A. Signup trigger =================
  perform pg_temp.expect('Signup trigger', 'profile created for every new user',
    (select count(*) from public.profiles where email like '%@rls-test.foodloop.invalid') = 8);
  perform pg_temp.expect('Signup trigger', 'role "donor" from signup is honoured',
    (select role from public.profiles where id = donor_a) = 'donor');
  perform pg_temp.expect('Signup trigger', 'role "receiver" from signup is honoured',
    (select role from public.profiles where id = recv_r) = 'receiver');
  perform pg_temp.expect('Signup trigger', 'signing up with role "admin" gives only "receiver"',
    (select role from public.profiles where id = sneaky) = 'receiver');
  perform pg_temp.expect('Signup trigger', 'nonsense role becomes "receiver"',
    (select role from public.profiles where id = junk) = 'receiver');
  perform pg_temp.expect('Signup trigger', 'organisation name is saved',
    (select organization_name from public.profiles where id = recv_o) = 'Test Community Kitchen');

  -- ================= B. Profiles =================
  perform pg_temp.expect_rows('Profiles', 'a donor sees only their own profile', donor_a,
    $q$select 1 from public.profiles$q$, 1);
  perform pg_temp.expect_rows('Profiles', 'an admin sees all profiles', admin_x,
    $q$select 1 from public.profiles where email like '%@rls-test.foodloop.invalid'$q$, 8);
  perform pg_temp.expect_rows('Profiles', 'anonymous visitors cannot read profiles', null,
    $q$select 1 from public.profiles$q$, -1);
  perform pg_temp.expect_as('Profiles', 'user can edit own name', donor_a,
    format($q$update public.profiles set full_name = 'Renamed A' where id = %L$q$, donor_a), 'ok:1');
  perform pg_temp.expect_as('Profiles', 'user CANNOT promote self to admin', donor_a,
    format($q$update public.profiles set role = 'admin' where id = %L$q$, donor_a), 'err:42501');
  perform pg_temp.expect_as('Profiles', 'user CANNOT switch own role', recv_r,
    format($q$update public.profiles set role = 'donor' where id = %L$q$, recv_r), 'err:42501');
  perform pg_temp.expect_as('Profiles', 'user CANNOT change own email in profile', donor_a,
    format($q$update public.profiles set email = 'x@y.z' where id = %L$q$, donor_a), 'err:42501');
  perform pg_temp.expect_as('Profiles', 'user CANNOT edit someone else''s profile', donor_a,
    format($q$update public.profiles set full_name = 'Hacked' where id = %L$q$, donor_b), 'ok:0');
  perform pg_temp.expect_as('Profiles', 'user CANNOT insert a profile directly', donor_a,
    format($q$insert into public.profiles (id, full_name, email) values (gen_random_uuid(), 'x', 'x@y.z')$q$), 'err:%');
  perform pg_temp.expect_as('Profiles', 'user CANNOT delete a profile', donor_a,
    format($q$delete from public.profiles where id = %L$q$, donor_a), 'err:42501');

  -- ================= C. Donations =================
  base := $q$insert into public.donations (donor_id, title, description, category, quantity, unit, public_area,
      pickup_date, pickup_deadline, storage_condition) values (%L, 'RLS test bread',
      'Loaves left over from today, packed in paper bags.', 'bakery', 20, 'pieces', 'Testville',
      current_date, now() + interval '3 hours', 'room')$q$;

  perform pg_temp.expect_as('Donations', 'donor can create a donation as themselves', donor_a, format(base, donor_a), 'ok:1');
  perform pg_temp.expect_as('Donations', 'donor CANNOT create a donation as another donor', donor_a, format(base, donor_b), 'err:42501');
  perform pg_temp.expect_as('Donations', 'receiver CANNOT create donations', recv_r, format(base, recv_r), 'err:42501');
  perform pg_temp.expect_as('Donations', 'anonymous visitor CANNOT create donations', null, format(base, donor_a), 'err:%');
  perform pg_temp.expect_as('Donations', 'a status cannot be chosen at creation', donor_a,
    $q$insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition, status)
       values (gen_random_uuid(), 'x','x','bakery',1,'pieces','x',current_date, now() + interval '1 hour','room','completed')$q$, 'err:42501');

  select id into don1 from public.donations where donor_id = donor_a and title = 'RLS test bread';

  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition, receiver_preference)
  values (donor_a, 'RLS orgs only', 'Only organisations may request this listing.', 'prepared', 10, 'meals', 'Testville', current_date, now() + interval '3 hours', 'refrigerated', 'organizations')
  returning id into don_org;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition)
  values (donor_a, 'RLS to be cancelled', 'This listing will be cancelled by its donor.', 'produce', 5, 'kilograms', 'Testville', current_date, now() + interval '3 hours', 'room')
  returning id into don2;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition, created_at)
  values (donor_a, 'RLS past deadline', 'Deadline has already passed for this listing.', 'dairy', 5, 'packs', 'Testville', current_date, now() - interval '1 hour', 'refrigerated', now() - interval '5 hours')
  returning id into don_exp;

  perform pg_temp.expect_rows('Donations', 'receiver can see an available listing', recv_r, format($q$select 1 from public.donations where id = %L$q$, don1), 1);
  perform pg_temp.expect_rows('Donations', 'listing past its pickup deadline is hidden from receivers', recv_r, format($q$select 1 from public.donations where id = %L$q$, don_exp), 0);
  perform pg_temp.expect_rows('Donations', 'the donor still sees their own past-deadline listing', donor_a, format($q$select 1 from public.donations where id = %L$q$, don_exp), 1);
  perform pg_temp.expect_rows('Donations', 'anonymous visitors cannot read donations', null, $q$select 1 from public.donations$q$, -1);
  perform pg_temp.expect_as('Donations', 'receiver CANNOT edit a donation', recv_r, format($q$update public.donations set title = 'Hacked' where id = %L$q$, don1), 'ok:0');
  perform pg_temp.expect_as('Donations', 'another donor CANNOT edit my donation', donor_b, format($q$update public.donations set title = 'Hacked' where id = %L$q$, don1), 'ok:0');
  perform pg_temp.expect_as('Donations', 'donor can edit own available donation', donor_a, format($q$update public.donations set title = 'RLS test bread (edited)' where id = %L$q$, don1), 'ok:1');
  perform pg_temp.expect_as('Donations', 'donor CANNOT reassign a donation to someone else', donor_a, format($q$update public.donations set donor_id = %L where id = %L$q$, donor_b, don1), 'err:42501');
  perform pg_temp.expect_as('Donations', 'donor CANNOT mark own donation completed', donor_a, format($q$update public.donations set status = 'completed' where id = %L$q$, don1), 'err:42501');
  perform pg_temp.expect_as('Donations', 'donor can cancel own donation', donor_a, format($q$update public.donations set status = 'cancelled' where id = %L$q$, don2), 'ok:1');
  perform pg_temp.expect_as('Donations', 'cancelled donation cannot be edited', donor_a, format($q$update public.donations set title = 'Back from the dead' where id = %L$q$, don2), 'err:42501');
  perform pg_temp.expect_as('Donations', 'donor CANNOT re-open a cancelled donation', donor_a, format($q$update public.donations set status = 'available' where id = %L$q$, don2), 'err:42501');
  perform pg_temp.expect_rows('Donations', 'cancelled donation is hidden from receivers', recv_r, format($q$select 1 from public.donations where id = %L$q$, don2), 0);
  perform pg_temp.expect_as('Donations', 'nobody can delete donations from the browser', donor_a, format($q$delete from public.donations where id = %L$q$, don1), 'err:42501');
  perform pg_temp.expect('Donations', 'public donations table has no address column',
    (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'donations' and column_name ilike '%address%') = 0);

  -- ================= D. Requests =================
  perform pg_temp.expect_as('Requests', 'receiver can request an available donation', recv_r,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity, message) values (%L, %L, 5, 'Hello')$q$, don1, recv_r), 'ok:1');
  select id into req1 from public.donation_requests where donation_id = don1 and receiver_id = recv_r;

  perform pg_temp.expect_as('Requests', 'request for MORE than available is refused', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 999)$q$, don1, recv_s), 'err:42501');
  perform pg_temp.expect_as('Requests', 'request for zero is refused', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 0)$q$, don1, recv_s), 'err:23514');
  perform pg_temp.expect_as('Requests', 'donor accounts CANNOT create requests', donor_b,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don1, donor_b), 'err:42501');
  perform pg_temp.expect_as('Requests', 'cannot create a request in someone else''s name', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don1, recv_r), 'err:42501');
  perform pg_temp.expect_as('Requests', 'cannot create a request that is already approved', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity, status) values (%L, %L, 1, 'approved')$q$, don1, recv_s), 'err:42501');
  perform pg_temp.expect_as('Requests', 'a second live request on the same donation is refused', recv_r,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don1, recv_r), 'err:23505');
  perform pg_temp.expect_as('Requests', 'cannot request a cancelled donation', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don2, recv_s), 'err:42501');
  perform pg_temp.expect_as('Requests', 'cannot request a donation past its deadline', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don_exp, recv_s), 'err:42501');
  perform pg_temp.expect_as('Requests', 'individual CANNOT request an organisations-only donation', recv_r,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don_org, recv_r), 'err:42501');
  perform pg_temp.expect_as('Requests', 'organisation CAN request an organisations-only donation', recv_o,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, don_org, recv_o), 'ok:1');

  perform pg_temp.expect_rows('Requests', 'receiver sees their own request', recv_r, format($q$select 1 from public.donation_requests where id = %L$q$, req1), 1);
  perform pg_temp.expect_rows('Requests', 'donor sees requests on their donation', donor_a, format($q$select 1 from public.donation_requests where id = %L$q$, req1), 1);
  perform pg_temp.expect_rows('Requests', 'other donor does NOT see the request', donor_b, format($q$select 1 from public.donation_requests where id = %L$q$, req1), 0);
  perform pg_temp.expect_rows('Requests', 'other receiver does NOT see the request', recv_s, format($q$select 1 from public.donation_requests where id = %L$q$, req1), 0);
  perform pg_temp.expect_rows('Requests', 'anonymous visitors cannot read requests', null, $q$select 1 from public.donation_requests$q$, -1);

  perform pg_temp.expect_as('Requests', 'receiver CANNOT approve their own request', recv_r, format($q$update public.donation_requests set status = 'approved' where id = %L$q$, req1), 'err:42501');
  perform pg_temp.expect_as('Requests', 'other donor CANNOT approve it', donor_b, format($q$update public.donation_requests set status = 'approved' where id = %L$q$, req1), 'ok:0');
  perform pg_temp.expect_as('Requests', 'donor CANNOT alter the requested quantity', donor_a, format($q$update public.donation_requests set requested_quantity = 1 where id = %L$q$, req1), 'err:42501');
  perform pg_temp.expect_as('Requests', 'donor CANNOT skip straight to collected', donor_a, format($q$update public.donation_requests set status = 'collected' where id = %L$q$, req1), 'err:42501');

  -- ================= E. Private pickup details =================
  perform pg_temp.expect_as('Private address', 'donor can save the exact address for own donation', donor_a,
    format($q$insert into public.donation_private_details (donation_id, exact_pickup_address) values (%L, 'House 12, Road 5, Testville')$q$, don1), 'ok:1');
  perform pg_temp.expect_as('Private address', 'other donor CANNOT add details to my donation', donor_b,
    format($q$insert into public.donation_private_details (donation_id, exact_pickup_address) values (%L, 'Nowhere 99')$q$, don_org), 'err:42501');
  perform pg_temp.expect_rows('Private address', 'donor can read own address', donor_a, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 1);
  perform pg_temp.expect_rows('Private address', 'other donor CANNOT read it', donor_b, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_rows('Private address', 'receiver WITHOUT a request CANNOT read it', recv_s, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_rows('Private address', 'receiver with only a PENDING request CANNOT read it', recv_r, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_rows('Private address', 'anonymous visitors cannot read it', null, $q$select 1 from public.donation_private_details$q$, -1);

  perform pg_temp.expect_as('Requests', 'donor can approve a pending request', donor_a, format($q$update public.donation_requests set status = 'approved' where id = %L$q$, req1), 'ok:1');
  perform pg_temp.expect_rows('Private address', 'receiver with an APPROVED request CAN read it', recv_r, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 1);
  perform pg_temp.expect_rows('Private address', 'a different receiver STILL cannot read it', recv_s, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_rows('Private address', 'another donor STILL cannot read it', donor_b, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_as('Private address', 'approved receiver CANNOT change the address', recv_r, format($q$update public.donation_private_details set exact_pickup_address = 'Elsewhere 1' where donation_id = %L$q$, don1), 'ok:0');
  perform pg_temp.expect_rows('Private address', 'an admin can read it', admin_x, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 1);
  perform pg_temp.expect_as('Requests', 'receiver CANNOT mark their own request collected', recv_r, format($q$update public.donation_requests set status = 'collected' where id = %L$q$, req1), 'err:42501');
  perform pg_temp.expect_as('Requests', 'donor can mark an approved request collected', donor_a, format($q$update public.donation_requests set status = 'collected' where id = %L$q$, req1), 'ok:1');
  perform pg_temp.expect_rows('Private address', 'after collection the receiver no longer sees the address', recv_r, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_as('Requests', 'a collected request cannot be reset to pending', donor_a, format($q$update public.donation_requests set status = 'pending' where id = %L$q$, req1), 'err:42501');
  perform pg_temp.expect_as('Requests', 'receiver can cancel their own pending request', recv_o,
    format($q$update public.donation_requests set status = 'cancelled' where donation_id = %L and receiver_id = %L$q$, don_org, recv_o), 'ok:1');

  -- ================= F. Notifications =================
  insert into public.notifications (user_id, title, message, type) values
    (recv_r, 'Request approved', 'Your request was approved.', 'request_approved'),
    (recv_s, 'Welcome', 'Welcome to FoodLoop.', 'system');
  -- (Phase 3 adds trigger-written notifications, so assert "only mine" and "at least one" rather than an exact count.)
  perform pg_temp.expect_rows('Notifications', 'user sees ONLY their own notifications', recv_r, format($q$select 1 from public.notifications where user_id <> %L$q$, recv_r), 0);
  n := pg_temp.rows_as(recv_r, $q$select 1 from public.notifications$q$);
  perform pg_temp.expect('Notifications', 'user can see their own notifications', n >= 1, 'got ' || n);
  perform pg_temp.expect_rows('Notifications', 'user cannot read another user''s notifications', recv_r, format($q$select 1 from public.notifications where user_id = %L$q$, recv_s), 0);
  perform pg_temp.expect_rows('Notifications', 'anonymous visitors cannot read notifications', null, $q$select 1 from public.notifications$q$, -1);
  r := pg_temp.try_as(recv_r, format($q$update public.notifications set is_read = true where user_id = %L$q$, recv_r));
  perform pg_temp.expect('Notifications', 'user can mark their own notifications read', r like 'ok:%' and r <> 'ok:0', 'got ' || r);
  perform pg_temp.expect_as('Notifications', 'user CANNOT rewrite notification text', recv_r, format($q$update public.notifications set title = 'Hacked' where user_id = %L$q$, recv_r), 'err:42501');
  perform pg_temp.expect_as('Notifications', 'user CANNOT mark someone else''s notification', recv_r, format($q$update public.notifications set is_read = true where user_id = %L$q$, recv_s), 'ok:0');
  perform pg_temp.expect_as('Notifications', 'user CANNOT create notifications', recv_r,
    format($q$insert into public.notifications (user_id, title, message, type) values (%L, 'x', 'x', 'system')$q$, recv_r), 'err:42501');
  perform pg_temp.expect_as('Notifications', 'user CANNOT delete notifications', recv_r, $q$delete from public.notifications$q$, 'err:42501');

  -- ================= G. Impact records =================
  insert into public.impact_records (donation_id, donor_id, receiver_id, estimated_meals, estimated_weight_kg)
  values (don1, donor_a, recv_r, 5, 2.5);
  perform pg_temp.expect_rows('Impact', 'donor sees impact for their donation', donor_a, $q$select 1 from public.impact_records$q$, 1);
  perform pg_temp.expect_rows('Impact', 'receiver sees impact for their pickup', recv_r, $q$select 1 from public.impact_records$q$, 1);
  perform pg_temp.expect_rows('Impact', 'uninvolved receiver sees nothing', recv_s, $q$select 1 from public.impact_records$q$, 0);
  perform pg_temp.expect_rows('Impact', 'uninvolved donor sees nothing', donor_b, $q$select 1 from public.impact_records$q$, 0);
  perform pg_temp.expect_rows('Impact', 'an admin sees it', admin_x, $q$select 1 from public.impact_records$q$, 1);
  perform pg_temp.expect_as('Impact', 'user CANNOT create impact records', donor_a,
    format($q$insert into public.impact_records (donation_id, donor_id, receiver_id, estimated_meals, estimated_weight_kg) values (%L, %L, %L, 99, 99)$q$, don_org, donor_a, recv_s), 'err:42501');
  perform pg_temp.expect_as('Impact', 'user CANNOT edit impact records', donor_a, $q$update public.impact_records set estimated_meals = 9999$q$, 'err:42501');
  perform pg_temp.expect_as('Impact', 'user CANNOT delete impact records', donor_a, $q$delete from public.impact_records$q$, 'err:42501');

  -- ================= H. Public donor view =================
  perform pg_temp.expect_rows('Donor view', 'signed-in user can see a donor who has listings', recv_s, format($q$select 1 from public.public_donor_profiles where id = %L$q$, donor_a), 1);
  perform pg_temp.expect_rows('Donor view', 'a donor with no listings is not listed', recv_s, format($q$select 1 from public.public_donor_profiles where id = %L$q$, donor_b), 0);
  perform pg_temp.expect_rows('Donor view', 'receivers are never listed', donor_a, format($q$select 1 from public.public_donor_profiles where id = %L$q$, recv_r), 0);
  perform pg_temp.expect_rows('Donor view', 'anonymous visitors cannot read the view', null, $q$select 1 from public.public_donor_profiles$q$, -1);
  perform pg_temp.expect('Donor view', 'view exposes no email or phone',
    (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'public_donor_profiles' and column_name in ('email', 'phone')) = 0);

  -- ================= I. Structure =================
  perform pg_temp.expect('Structure', 'RLS is enabled on all 6 tables',
    (select count(*) from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
      where ns.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
        and c.relname in ('profiles','donations','donation_requests','donation_private_details','notifications','impact_records')) = 6);
  perform pg_temp.expect('Structure', 'every table has at least one policy',
    (select count(distinct tablename) from pg_policies where schemaname = 'public'
      and tablename in ('profiles','donations','donation_requests','donation_private_details','notifications','impact_records')) = 6);
  perform pg_temp.expect('Structure', 'no policy is a blanket "true"',
    (select count(*) from pg_policies where schemaname = 'public' and (qual = 'true' or with_check = 'true')) = 0);
  perform pg_temp.expect('Structure', 'no policy applies to anonymous visitors',
    (select count(*) from pg_policies where schemaname = 'public' and (roles::text like '%anon%' or roles::text like '%public%')) = 0);
  perform pg_temp.expect_as('Structure', 'anonymous visitors cannot call is_admin()', null, 'select public.is_admin()', 'err:42501');
end
$test$;

-- 3. clean up every test row (cascades through profiles and all dependent tables)
delete from auth.users where email like '%@rls-test.foodloop.invalid';
select pg_temp.expect('Cleanup', 'all test data removed',
  (select count(*) from public.profiles where email like '%@rls-test.foodloop.invalid') = 0);

-- 4. RESULT: failures are listed first. Every row should say PASS.
select case when passed then 'PASS' else 'FAIL' end as result, area, check_name, detail
from _rls_results
order by passed, n;
