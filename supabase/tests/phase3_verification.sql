-- =====================================================================================
-- FoodLoop  |  Phase 3 verification (requests, approval, reserved quantity, notifications)
-- Run AFTER the Phase 3 migration: SQL Editor -> New query -> paste -> Run.
-- Throw-away users (emails ending @rls-test.foodloop.invalid); every action is tried "as" a user;
-- PASS/FAIL per check, failures first; it deletes its own data afterwards.
--
-- Not covered here: two approvals happening at the SAME INSTANT (a single SQL session can't do that).
-- The donation row is locked inside the approval trigger to serialise them; see supabase/README.md.
-- =====================================================================================

delete from auth.users where email like '%@rls-test.foodloop.invalid';

create temp table _p3_results (n serial, area text, check_name text, passed boolean, detail text);

create or replace function pg_temp.become(uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    case when uid is null then json_build_object('role', 'anon')::text
         else json_build_object('sub', uid::text, 'role', 'authenticated')::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  execute case when uid is null then 'set local role anon' else 'set local role authenticated' end;
end $f$;

-- Runs a statement as a user. Returns 'ok:<rows>' or 'err:<sqlstate>'.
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

-- Runs a statement as a user. Returns 'ok' or the error MESSAGE (so we can check the exact "foodloop:..." code).
create or replace function pg_temp.err_as(uid uuid, stmt text) returns text language plpgsql as $f$
declare result text;
begin
  perform pg_temp.become(uid);
  begin
    execute stmt;
    result := 'ok';
  exception when others then
    result := sqlerrm;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  return result;
end $f$;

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
  insert into _p3_results (area, check_name, passed, detail) values (p_area, p_name, coalesce(ok, false), p_detail);
end $f$;

create or replace function pg_temp.expect_as(p_area text, p_name text, uid uuid, stmt text, expected text)
returns void language plpgsql as $f$
declare r text;
begin
  r := pg_temp.try_as(uid, stmt);
  perform pg_temp.expect(p_area, p_name, r like expected, 'expected ' || expected || ', got ' || r);
end $f$;

-- Passes only if the statement fails with a message containing the given foodloop code.
create or replace function pg_temp.expect_err(p_area text, p_name text, uid uuid, stmt text, fragment text)
returns void language plpgsql as $f$
declare r text;
begin
  r := pg_temp.err_as(uid, stmt);
  perform pg_temp.expect(p_area, p_name, r like '%' || fragment || '%', 'expected an error containing "' || fragment || '", got ' || left(r, 120));
end $f$;

create or replace function pg_temp.expect_rows(p_area text, p_name text, uid uuid, q text, expected bigint)
returns void language plpgsql as $f$
declare n bigint;
begin
  n := pg_temp.rows_as(uid, q);
  perform pg_temp.expect(p_area, p_name, n = expected, 'expected ' || expected || ' rows, got ' || n);
end $f$;

do $test$
declare
  donor_a uuid := '10000000-0000-0000-0000-0000000000a1';
  donor_b uuid := '10000000-0000-0000-0000-0000000000b2';
  recv_r  uuid := '20000000-0000-0000-0000-0000000000c3';   -- individual receiver
  recv_o  uuid := '20000000-0000-0000-0000-0000000000d4';   -- organisation receiver
  recv_s  uuid := '20000000-0000-0000-0000-0000000000e5';   -- second individual
  d_main uuid; d_other uuid; d_exp uuid; d_org uuid; d_cancel uuid; d_full uuid; d_gone uuid;
  r_a uuid; r_b uuid; r_c uuid; r_full uuid; r_x uuid; r_y uuid;
  n bigint;
  req_tpl text;
  edit_tpl text;
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
   (donor_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p3-donor-a@rls-test.foodloop.invalid', '{"full_name":"P3 Donor A","role":"donor"}', now(), now()),
   (donor_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p3-donor-b@rls-test.foodloop.invalid', '{"full_name":"P3 Donor B","role":"donor"}', now(), now()),
   (recv_r,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p3-recv-r@rls-test.foodloop.invalid',  '{"full_name":"Test Receiver R","role":"receiver"}', now(), now()),
   (recv_o,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p3-recv-o@rls-test.foodloop.invalid',  '{"full_name":"Org Person","role":"receiver","organization_name":"P3 Community Kitchen"}', now(), now()),
   (recv_s,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p3-recv-s@rls-test.foodloop.invalid',  '{"full_name":"Test Receiver S","role":"receiver"}', now(), now());

  -- donations, created directly (as the SQL editor would)
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition)
  values (donor_a, 'P3 main', 'Main donation used for the request workflow tests.', 'bakery', 10, 'pieces', 'Testville', current_date, now() + interval '3 hours', 'room') returning id into d_main;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition)
  values (donor_b, 'P3 other donor', 'A donation owned by the second donor for tests.', 'bakery', 10, 'pieces', 'Testville', current_date, now() + interval '3 hours', 'room') returning id into d_other;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition, created_at)
  values (donor_a, 'P3 expired', 'This donation is already past its pickup deadline.', 'bakery', 5, 'pieces', 'Testville', current_date, now() - interval '1 hour', 'room', now() - interval '5 hours') returning id into d_exp;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition, receiver_preference)
  values (donor_a, 'P3 orgs only', 'Only organisations may request this donation.', 'prepared', 5, 'meals', 'Testville', current_date, now() + interval '3 hours', 'refrigerated', 'organizations') returning id into d_org;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition)
  values (donor_a, 'P3 cancelled later', 'This donation gets cancelled with open requests.', 'produce', 6, 'kilograms', 'Testville', current_date, now() + interval '3 hours', 'room') returning id into d_cancel;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition)
  values (donor_a, 'P3 fully allocated', 'This donation is fully reserved then collected.', 'packaged', 4, 'packs', 'Testville', current_date, now() + interval '3 hours', 'room') returning id into d_full;
  insert into public.donations (donor_id, title, description, category, quantity, unit, public_area, pickup_date, pickup_deadline, storage_condition, status)
  values (donor_a, 'P3 already cancelled', 'This donation was cancelled before anyone asked.', 'dairy', 5, 'packs', 'Testville', current_date, now() + interval '3 hours', 'refrigerated', 'cancelled') returning id into d_gone;
  insert into public.donation_private_details (donation_id, exact_pickup_address, additional_private_instructions)
  select id, 'House 12, Road 5, Testville', 'Side gate' from public.donations where title like 'P3 %';

  req_tpl := $q$select public.create_request(p_donation_id => %1$L, p_quantity => %2$s, p_message => %3$L)$q$;
  edit_tpl := $q$select public.update_donation(p_id => %1$L, p_title => 'P3 main', p_description => 'Main donation used for the request workflow tests.', p_category => 'bakery',
      p_quantity => %2$s, p_unit => 'pieces', p_public_area => 'Testville', p_pickup_date => current_date, p_pickup_deadline => now() + interval '3 hours',
      p_storage_condition => 'room', p_allergens => null, p_pickup_instructions => null, p_receiver_preference => 'anyone',
      p_exact_pickup_address => 'House 12, Road 5, Testville', p_private_instructions => null)$q$;

  -- ================= A. Making a request =================
  perform pg_temp.expect_as('Request', 'a receiver can request an available donation', recv_r, format(req_tpl, d_main, '6', 'Hello'), 'ok:1');
  select id into r_a from public.donation_requests where donation_id = d_main and receiver_id = recv_r;
  perform pg_temp.expect('Request', 'it is stored as PENDING and owned by the caller',
    (select status = 'pending' and receiver_id = recv_r and requested_quantity = 6 and message = 'Hello' from public.donation_requests where id = r_a));
  perform pg_temp.expect('Notify', 'the DONOR was notified of the new request (by a database trigger)',
    (select count(*) from public.notifications where user_id = donor_a and type = 'request_received' and related_request_id = r_a and message like '%Test Receiver R%') = 1);
  perform pg_temp.expect('Request', 'a pending request does not reserve anything yet', (select quantity_reserved from public.donations where id = d_main) = 0);

  perform pg_temp.expect_err('Request', 'more than what is left is refused', recv_s, format(req_tpl, d_main, '11', null), 'over_quantity');
  perform pg_temp.expect_err('Request', 'zero is refused', recv_s, format(req_tpl, d_main, '0', null), 'invalid_quantity');
  perform pg_temp.expect_err('Request', 'a negative quantity is refused', recv_s, format(req_tpl, d_main, '-2', null), 'invalid_quantity');
  perform pg_temp.expect_err('Request', 'donor accounts cannot request', donor_b, format(req_tpl, d_main, '1', null), 'not_receiver');
  perform pg_temp.expect_as('Request', 'anonymous visitors cannot call create_request', null, format(req_tpl, d_main, '1', null), 'err:42501');
  perform pg_temp.expect_as('Request', 'a second live request on the same donation is refused', recv_r, format(req_tpl, d_main, '1', null), 'err:23505');
  perform pg_temp.expect_err('Request', 'a donation past its deadline cannot be requested', recv_s, format(req_tpl, d_exp, '1', null), 'donation_unavailable');
  perform pg_temp.expect_err('Request', 'a cancelled donation cannot be requested', recv_s, format(req_tpl, d_gone, '1', null), 'donation_unavailable');
  perform pg_temp.expect_err('Request', 'an individual cannot request an organisations-only donation', recv_r, format(req_tpl, d_org, '1', null), 'preference_mismatch');
  perform pg_temp.expect_as('Request', 'an organisation can request it', recv_o, format(req_tpl, d_org, '2', null), 'ok:1');
  -- the table policy is the backstop even if create_request were bypassed
  perform pg_temp.expect_as('Request', 'direct insert beyond what is left is refused (policy backstop)', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 11)$q$, d_main, recv_s), 'err:42501');
  perform pg_temp.expect_as('Request', 'direct insert in someone else''s name is refused', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity) values (%L, %L, 1)$q$, d_main, recv_r), 'err:42501');
  perform pg_temp.expect_as('Request', 'a receiver cannot pre-approve by inserting status "approved"', recv_s,
    format($q$insert into public.donation_requests (donation_id, receiver_id, requested_quantity, status) values (%L, %L, 1, 'approved')$q$, d_main, recv_s), 'err:42501');

  -- ================= B. Who sees what =================
  perform pg_temp.expect_rows('Visibility', 'a receiver sees only their own requests', recv_r, $q$select 1 from public.donation_requests$q$, 1);
  perform pg_temp.expect_rows('Visibility', 'another receiver sees none of them', recv_s, format($q$select 1 from public.donation_requests where id = %L$q$, r_a), 0);
  perform pg_temp.expect_rows('Visibility', 'the donor sees it through incoming_requests', donor_a, format($q$select 1 from public.incoming_requests where request_id = %L$q$, r_a), 1);
  perform pg_temp.expect_rows('Visibility', 'another donor sees NO incoming requests of mine', donor_b, $q$select 1 from public.incoming_requests$q$, 0);
  perform pg_temp.expect_rows('Visibility', 'a receiver gets nothing from incoming_requests', recv_r, $q$select 1 from public.incoming_requests$q$, 0);
  perform pg_temp.expect_rows('Visibility', 'anonymous visitors cannot read incoming_requests', null, $q$select 1 from public.incoming_requests$q$, -1);
  -- (The view filters to the CALLER's donations, so these must run as the donor, not as the SQL editor user.)
  perform pg_temp.expect_rows('Visibility', 'the donor sees the receiver''s NAME and type', donor_a,
    format($q$select 1 from public.incoming_requests where request_id = %L and receiver_name = 'Test Receiver R' and receiver_type = 'individual'$q$, r_a), 1);
  perform pg_temp.expect_rows('Visibility', 'an organisation shows as its organisation name', donor_a,
    format($q$select 1 from public.incoming_requests where donation_id = %L and receiver_name = 'P3 Community Kitchen' and receiver_type = 'organisation'$q$, d_org), 1);
  perform pg_temp.expect('Visibility', 'the view exposes no email, phone or receiver id',
    (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'incoming_requests' and column_name in ('email', 'phone', 'receiver_id')) = 0);

  -- ================= C. Quantity cannot be forged =================
  perform pg_temp.expect_as('Reserved', 'the browser CANNOT write quantity_reserved', donor_a, format($q$update public.donations set quantity_reserved = 5 where id = %L$q$, d_main), 'err:42501');
  perform pg_temp.expect_as('Reserved', 'the browser CANNOT set a donation to "reserved"', donor_a, format($q$update public.donations set status = 'reserved' where id = %L$q$, d_main), 'err:42501');
  perform pg_temp.expect_as('Reserved', 'the browser CANNOT set a donation to "completed"', donor_a, format($q$update public.donations set status = 'completed' where id = %L$q$, d_main), 'err:42501');

  -- ================= D. Approval =================
  perform pg_temp.expect_as('Request', 'receiver S makes a second request (6)', recv_s, format(req_tpl, d_main, '6', null), 'ok:1');
  select id into r_b from public.donation_requests where donation_id = d_main and receiver_id = recv_s;

  perform pg_temp.expect_err('Approval', 'ANOTHER donor cannot approve it', donor_b, format($q$select public.set_request_status(%L, 'approved')$q$, r_a), 'not_found');
  perform pg_temp.expect_err('Approval', 'an unrelated receiver cannot approve it', recv_s, format($q$select public.set_request_status(%L, 'approved')$q$, r_a), 'not_found');
  perform pg_temp.expect_err('Approval', 'the receiver cannot approve their OWN request', recv_r, format($q$select public.set_request_status(%L, 'approved')$q$, r_a), 'invalid_transition');
  perform pg_temp.expect_as('Approval', 'direct table update by another donor changes nothing', donor_b, format($q$update public.donation_requests set status = 'approved' where id = %L$q$, r_a), 'ok:0');
  perform pg_temp.expect('Approval', 'still pending after all those attempts', (select status from public.donation_requests where id = r_a) = 'pending');

  perform pg_temp.expect_as('Approval', 'the donation''s owner can approve (6 of 10)', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_a), 'ok:1');
  perform pg_temp.expect('Reserved', 'quantity_reserved is now 6 and the donation is still open',
    (select quantity_reserved = 6 and status = 'available' from public.donations where id = d_main));
  perform pg_temp.expect('Notify', 'the RECEIVER was notified of the approval',
    (select count(*) from public.notifications where user_id = recv_r and type = 'request_approved' and related_request_id = r_a) = 1);

  perform pg_temp.expect_err('Approval', 'approving a second request (6) beyond what is left (4) is REFUSED', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_b), 'over_capacity');
  perform pg_temp.expect('Approval', 'the refused request is untouched and nothing extra was reserved',
    (select status from public.donation_requests where id = r_b) = 'pending' and (select quantity_reserved from public.donations where id = d_main) = 6);
  perform pg_temp.expect_as('Approval', 'direct table update cannot bypass the limit either', donor_a, format($q$update public.donation_requests set status = 'approved' where id = %L$q$, r_b), 'err:P0001');
  perform pg_temp.expect('Approval', 'the rejected-by-limit attempt rolled back completely',
    (select status from public.donation_requests where id = r_b) = 'pending' and (select quantity_reserved from public.donations where id = d_main) = 6);

  perform pg_temp.expect_as('Request', 'an organisation requests exactly what is left (4)', recv_o, format(req_tpl, d_main, '4', null), 'ok:1');
  select id into r_c from public.donation_requests where donation_id = d_main and receiver_id = recv_o;
  perform pg_temp.expect_as('Approval', 'approving exactly what is left is allowed', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_c), 'ok:1');
  perform pg_temp.expect('Reserved', 'fully reserved: reserved = 10 and the donation becomes "reserved"',
    (select quantity_reserved = 10 and status = 'reserved' from public.donations where id = d_main));
  perform pg_temp.expect_rows('Reserved', 'a fully reserved donation disappears from Explore for others', recv_s,
    format($q$select 1 from public.donations where status = 'available' and pickup_deadline > now() and id = %L$q$, d_main), 0);
  perform pg_temp.expect_rows('Reserved', 'but approved receivers can still open it', recv_r, format($q$select 1 from public.donations where id = %L$q$, d_main), 1);
  perform pg_temp.expect_err('Approval', 'nothing more can be approved once it is full', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_b), 'donation_unavailable');

  perform pg_temp.expect_as('Rejection', 'the donor can reject a pending request', donor_a, format($q$select public.set_request_status(%L, 'rejected')$q$, r_b), 'ok:1');
  perform pg_temp.expect('Notify', 'the receiver was notified of the rejection',
    (select count(*) from public.notifications where user_id = recv_s and type = 'request_rejected' and related_request_id = r_b) = 1);
  perform pg_temp.expect_err('Request', 'a new request on a fully reserved donation is refused', recv_s, format(req_tpl, d_main, '1', null), 'donation_unavailable');

  -- ================= E. Status order =================
  perform pg_temp.expect_err('Transitions', 'a rejected request cannot be approved later', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_b), 'invalid_transition');
  perform pg_temp.expect_err('Transitions', 'a rejected request cannot be collected', donor_a, format($q$select public.set_request_status(%L, 'collected')$q$, r_b), 'invalid_transition');
  perform pg_temp.expect_err('Transitions', 'the RECEIVER cannot mark their own request collected', recv_r, format($q$select public.set_request_status(%L, 'collected')$q$, r_a), 'invalid_transition');
  perform pg_temp.expect_err('Transitions', 'the donor cannot cancel on a receiver''s behalf', donor_a, format($q$select public.set_request_status(%L, 'cancelled')$q$, r_a), 'invalid_transition');
  perform pg_temp.expect_err('Transitions', 'unknown statuses are refused', donor_a, format($q$select public.set_request_status(%L, 'teleported')$q$, r_a), 'invalid_transition');
  perform pg_temp.expect_as('Transitions', 'direct update of the requested quantity is blocked', donor_a, format($q$update public.donation_requests set requested_quantity = 1 where id = %L$q$, r_a), 'err:42501');
  perform pg_temp.expect_as('Transitions', 'anonymous visitors cannot call set_request_status', null, format($q$select public.set_request_status(%L, 'approved')$q$, r_a), 'err:42501');

  -- ================= F. Private pickup address =================
  perform pg_temp.expect_rows('Private address', 'a receiver with an APPROVED request can read it', recv_r, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 1);
  perform pg_temp.expect_rows('Private address', 'the other approved receiver can read it', recv_o, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 1);
  perform pg_temp.expect_rows('Private address', 'a REJECTED receiver cannot', recv_s, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 0);
  perform pg_temp.expect_rows('Private address', 'a receiver who never asked cannot read ANY', recv_s, $q$select 1 from public.donation_private_details$q$, 0);
  perform pg_temp.expect_rows('Private address', 'another donor cannot', donor_b, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 0);
  perform pg_temp.expect_rows('Private address', 'anonymous visitors cannot', null, $q$select 1 from public.donation_private_details$q$, -1);
  perform pg_temp.expect_rows('Private address', 'the donor can read their own', donor_a, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 1);
  perform pg_temp.expect_rows('Private address', 'a PENDING receiver cannot (on the other donation)', recv_o, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_org), 0);

  -- ================= G. Receiver cancels an approved request: quantity returns =================
  perform pg_temp.expect_as('Cancel', 'a receiver can cancel their approved request', recv_o, format($q$select public.set_request_status(%L, 'cancelled')$q$, r_c), 'ok:1');
  perform pg_temp.expect('Cancel', 'the quantity (4) was released and the donation re-opened',
    (select quantity_reserved = 6 and status = 'available' from public.donations where id = d_main));
  perform pg_temp.expect('Notify', 'the DONOR was told about the cancellation',
    (select count(*) from public.notifications where user_id = donor_a and type = 'request_cancelled' and related_request_id = r_c) = 1);
  perform pg_temp.expect_rows('Private address', 'after cancelling, the receiver loses access to the address', recv_o, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 0);
  perform pg_temp.expect_rows('Reserved', 'the donation is visible on Explore again', recv_s, format($q$select 1 from public.donations where status = 'available' and pickup_deadline > now() and id = %L$q$, d_main), 1);

  -- ================= H. Collection =================
  perform pg_temp.expect_as('Collection', 'the donor can mark an approved request collected', donor_a, format($q$select public.set_request_status(%L, 'collected')$q$, r_a), 'ok:1');
  perform pg_temp.expect('Collection', 'status is collected and the amount stays counted',
    (select status from public.donation_requests where id = r_a) = 'collected' and (select quantity_reserved from public.donations where id = d_main) = 6);
  perform pg_temp.expect('Notify', 'the receiver was notified of the collection',
    (select count(*) from public.notifications where user_id = recv_r and type = 'request_collected' and related_request_id = r_a) = 1);
  perform pg_temp.expect_rows('Private address', 'after collection the receiver no longer reads the address', recv_r, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_main), 0);
  perform pg_temp.expect_err('Collection', 'a collected request cannot be changed again', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_a), 'invalid_transition');
  perform pg_temp.expect_err('Collection', 'a collected request cannot be cancelled', recv_r, format($q$select public.set_request_status(%L, 'cancelled')$q$, r_a), 'invalid_transition');

  -- fully allocated and fully collected => the donation is completed
  perform pg_temp.expect_as('Collection', 'receiver requests all 4 of another donation', recv_r, format(req_tpl, d_full, '4', null), 'ok:1');
  select id into r_full from public.donation_requests where donation_id = d_full;
  perform pg_temp.expect_as('Collection', 'donor approves it', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_full), 'ok:1');
  perform pg_temp.expect('Collection', 'fully reserved', (select status = 'reserved' and quantity_reserved = 4 from public.donations where id = d_full));
  perform pg_temp.expect_as('Collection', 'donor marks it collected', donor_a, format($q$select public.set_request_status(%L, 'collected')$q$, r_full), 'ok:1');
  perform pg_temp.expect('Collection', 'the donation is now COMPLETED', (select status from public.donations where id = d_full) = 'completed');
  perform pg_temp.expect_as('Collection', 'a completed donation cannot be cancelled by the donor', donor_a, format($q$update public.donations set status = 'cancelled' where id = %L$q$, d_full), 'err:42501');

  -- ================= I. Cancelling a donation closes its open requests =================
  perform pg_temp.expect_as('Cascade', 'receiver R makes a request (3 kg)', recv_r, format(req_tpl, d_cancel, '3', null), 'ok:1');
  perform pg_temp.expect_as('Cascade', 'organisation O makes a request (2 kg)', recv_o, format(req_tpl, d_cancel, '2', null), 'ok:1');
  select id into r_x from public.donation_requests where donation_id = d_cancel and receiver_id = recv_r;
  select id into r_y from public.donation_requests where donation_id = d_cancel and receiver_id = recv_o;
  perform pg_temp.expect_as('Cascade', 'donor approves one of them', donor_a, format($q$select public.set_request_status(%L, 'approved')$q$, r_y), 'ok:1');
  perform pg_temp.expect_as('Cascade', 'donor cancels the donation', donor_a, format($q$update public.donations set status = 'cancelled' where id = %L$q$, d_cancel), 'ok:1');
  perform pg_temp.expect('Cascade', 'both open requests were cancelled automatically',
    (select count(*) from public.donation_requests where donation_id = d_cancel and status = 'cancelled') = 2);
  perform pg_temp.expect('Cascade', 'both receivers were told the donation was cancelled',
    (select count(*) from public.notifications where type = 'donation_cancelled' and related_donation_id = d_cancel and user_id in (recv_r, recv_o)) = 2);
  perform pg_temp.expect('Cascade', 'the donor is not spammed with "request cancelled" for their own action',
    (select count(*) from public.notifications where user_id = donor_a and type = 'request_cancelled' and related_request_id in (r_x, r_y)) = 0);
  perform pg_temp.expect_rows('Cascade', 'a receiver can still see their closed request', recv_r, format($q$select 1 from public.donation_requests where id = %L$q$, r_x), 1);
  perform pg_temp.expect_rows('Cascade', 'and the cancelled donation itself', recv_r, format($q$select 1 from public.donations where id = %L$q$, d_cancel), 1);
  perform pg_temp.expect_rows('Cascade', 'an approved receiver loses the address when the donation is cancelled', recv_o, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, d_cancel), 0);

  -- ================= J. Editing once quantity is promised =================
  perform pg_temp.expect_err('Edit lock', 'quantity cannot change while approved quantity is reserved', donor_a, format(edit_tpl, d_main, '15'), 'quantity_locked');
  perform pg_temp.expect_as('Edit lock', 'other edits (same quantity) still work', donor_a, format(edit_tpl, d_main, '10'), 'ok:1');

  -- ================= K. Notifications are private and server-written =================
  perform pg_temp.expect_rows('Notifications', 'a receiver cannot read the donor''s notifications', recv_s, format($q$select 1 from public.notifications where user_id = %L$q$, donor_a), 0);
  n := pg_temp.rows_as(donor_a, $q$select 1 from public.notifications$q$);
  perform pg_temp.expect('Notifications', 'the donor can read their own', n >= 2, 'got ' || n);
  perform pg_temp.expect_as('Notifications', 'users still cannot create notifications themselves', recv_s,
    format($q$insert into public.notifications (user_id, title, message, type) values (%L, 'x', 'forged', 'system')$q$, donor_a), 'err:42501');
  perform pg_temp.expect_rows('Notifications', 'anonymous visitors cannot read notifications', null, $q$select 1 from public.notifications$q$, -1);

  -- ================= L. Structure =================
  perform pg_temp.expect('Structure', 'create_request and set_request_status run with the CALLER''s permissions',
    (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname in ('create_request', 'set_request_status') and not p.prosecdef) = 2);
  perform pg_temp.expect('Structure', 'anonymous visitors have no EXECUTE on them',
    (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname in ('create_request', 'set_request_status') and has_function_privilege('anon', p.oid, 'execute')) = 0);
  perform pg_temp.expect('Structure', 'the status/notification triggers are installed',
    (select count(*) from pg_trigger t where not t.tgisinternal and t.tgname in ('apply_request_status_change', 'notify_request_created', 'on_donation_cancelled', 'guard_request_update', 'guard_donation_update')) = 5);
  perform pg_temp.expect('Structure', 'every definer function pins its search_path',
    (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
      where ns.nspname = 'public' and p.prosecdef and p.proname in ('apply_request_status_change', 'notify_request_created', 'on_donation_cancelled', 'guard_request_update', 'guard_donation_update')
        and coalesce(array_to_string(p.proconfig, ','), '') like '%search_path=%') = 5);
  perform pg_temp.expect('Structure', 'reserved can never exceed the total (constraint exists)',
    exists (select 1 from pg_constraint where conname = 'donations_reserved_within_quantity'));
  perform pg_temp.expect('Structure', 'anonymous visitors have no access to incoming_requests',
    not has_table_privilege('anon', 'public.incoming_requests', 'select'));
  perform pg_temp.expect('Structure', 'Realtime publishes notifications (or Realtime is not installed)',
    not exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    or exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'));
end
$test$;

delete from auth.users where email like '%@rls-test.foodloop.invalid';
select pg_temp.expect('Cleanup', 'all test data removed',
  (select count(*) from public.profiles where email like '%@rls-test.foodloop.invalid') = 0
  and (select count(*) from public.donations where title like 'P3 %') = 0);

-- RESULT: failures first. Every row should say PASS.
select case when passed then 'PASS' else 'FAIL' end as result, area, check_name, detail
from _p3_results
order by passed, n;
