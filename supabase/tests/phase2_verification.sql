-- =====================================================================================
-- FoodLoop  |  Phase 2 verification (storage + create/edit donation functions)
-- Run AFTER the Phase 2 migration: SQL Editor -> New query -> paste -> Run.
-- Same idea as rls_verification.sql: throw-away users (emails ending @rls-test.foodloop.invalid),
-- actions tried "as" each user, PASS/FAIL per check (failures first), self-cleaning.
--
-- NOTE on the "Storage" checks: they add rows to storage.objects directly in SQL (no real files).
-- If ONLY the Storage rows fail and their detail shows an unexpected error code, that is the test
-- method, not necessarily your policies. In that case verify by uploading from the app instead.
-- =====================================================================================

delete from auth.users where email like '%@rls-test.foodloop.invalid';
set storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'food-images' and name like '10000000-0000-0000-0000-%';

create temp table _p2_results (n serial, area text, check_name text, passed boolean, detail text);

create or replace function pg_temp.become(uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    case when uid is null then json_build_object('role', 'anon')::text
         else json_build_object('sub', uid::text, 'role', 'authenticated')::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  execute case when uid is null then 'set local role anon' else 'set local role authenticated' end;
end $f$;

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
  insert into _p2_results (area, check_name, passed, detail) values (p_area, p_name, coalesce(ok, false), p_detail);
end $f$;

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

do $test$
declare
  donor_a uuid := '10000000-0000-0000-0000-0000000000a1';
  donor_b uuid := '10000000-0000-0000-0000-0000000000b2';
  recv_r  uuid := '20000000-0000-0000-0000-0000000000c3';
  don1 uuid; don2 uuid;
  create_tpl text;
  img_a text; img_b text;
  n bigint;
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
   (donor_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p2-donor-a@rls-test.foodloop.invalid', '{"full_name":"P2 Donor A","role":"donor","organization_name":"P2 Bakery"}', now(), now()),
   (donor_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p2-donor-b@rls-test.foodloop.invalid', '{"full_name":"P2 Donor B","role":"donor"}', now(), now()),
   (recv_r,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p2-recv-r@rls-test.foodloop.invalid',  '{"full_name":"P2 Receiver","role":"receiver"}', now(), now());

  img_a := 'https://abc.supabase.co/storage/v1/object/public/food-images/' || donor_a || '/photo.jpg';
  img_b := 'https://abc.supabase.co/storage/v1/object/public/food-images/' || donor_b || '/photo.jpg';

  -- %1 title, %2 exact address, %3 image url (NULL allowed), %4 quantity
  create_tpl := $q$select public.create_donation(
      p_title => %1$L, p_description => 'Loaves from today, packed in paper bags.', p_category => 'bakery',
      p_quantity => %4$s, p_unit => 'pieces', p_image_url => %3$L, p_public_area => 'Testville',
      p_pickup_date => current_date, p_pickup_deadline => now() + interval '3 hours',
      p_storage_condition => 'room', p_allergens => null, p_pickup_instructions => null,
      p_receiver_preference => 'anyone', p_exact_pickup_address => %2$L, p_private_instructions => 'Side gate')$q$;

  -- ================= A. Bucket configuration =================
  perform pg_temp.expect('Storage config', 'bucket "food-images" exists and is public (photos load in <img>)',
    exists (select 1 from storage.buckets where id = 'food-images' and public));
  perform pg_temp.expect('Storage config', 'server-side 5 MB limit is set',
    (select file_size_limit from storage.buckets where id = 'food-images') = 5242880);
  perform pg_temp.expect('Storage config', 'only JPG, PNG and WebP are allowed',
    (select allowed_mime_types from storage.buckets where id = 'food-images') @> array['image/jpeg','image/png','image/webp']
    and coalesce(array_length((select allowed_mime_types from storage.buckets where id = 'food-images'), 1), 0) = 3);
  perform pg_temp.expect('Storage config', 'exactly 3 food_images policies exist (insert, select own, delete own)',
    (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'food\_images\_%') = 3);
  perform pg_temp.expect('Storage config', 'none of them applies to anonymous visitors',
    (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'food\_images\_%'
       and (roles::text not like '%authenticated%' or roles::text like '%anon%' or roles::text like '%public%')) = 0);
  perform pg_temp.expect('Storage config', 'there is NO update policy (photos are never overwritten)',
    (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'food\_images\_%' and cmd = 'UPDATE') = 0);
  perform pg_temp.expect('Storage config', 'policies: one INSERT, one SELECT, one DELETE',
    (select string_agg(cmd, ',' order by cmd) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'food\_images\_%') = 'DELETE,INSERT,SELECT');

  -- ================= B. Who may upload =================
  perform pg_temp.expect_as('Storage', 'donor can upload into their OWN folder', donor_a,
    format($q$insert into storage.objects (bucket_id, name) values ('food-images', %L)$q$, donor_a || '/mine.jpg'), 'ok:1');
  perform pg_temp.expect_as('Storage', 'donor CANNOT upload into another user''s folder', donor_a,
    format($q$insert into storage.objects (bucket_id, name) values ('food-images', %L)$q$, donor_b || '/sneaky.jpg'), 'err:%');
  perform pg_temp.expect_as('Storage', 'donor CANNOT upload outside any folder', donor_a,
    $q$insert into storage.objects (bucket_id, name) values ('food-images', 'loose.jpg')$q$, 'err:%');
  perform pg_temp.expect_as('Storage', 'donor CANNOT upload into a different bucket via this policy', donor_a,
    format($q$insert into storage.objects (bucket_id, name) values ('some-other-bucket', %L)$q$, donor_a || '/x.jpg'), 'err:%');
  perform pg_temp.expect_as('Storage', 'receiver CANNOT upload, even into their own folder', recv_r,
    format($q$insert into storage.objects (bucket_id, name) values ('food-images', %L)$q$, recv_r || '/x.jpg'), 'err:%');
  perform pg_temp.expect_as('Storage', 'anonymous visitors CANNOT upload', null,
    format($q$insert into storage.objects (bucket_id, name) values ('food-images', %L)$q$, donor_a || '/anon.jpg'), 'err:%');
  perform pg_temp.expect_rows('Storage', 'donor can see their own uploaded file', donor_a,
    format($q$select 1 from storage.objects where bucket_id = 'food-images' and name = %L$q$, donor_a || '/mine.jpg'), 1);
  perform pg_temp.expect_rows('Storage', 'another donor CANNOT see it (no browsing of other folders)', donor_b,
    format($q$select 1 from storage.objects where bucket_id = 'food-images' and name = %L$q$, donor_a || '/mine.jpg'), 0);
  perform pg_temp.expect_rows('Storage', 'receiver CANNOT list the bucket', recv_r,
    $q$select 1 from storage.objects where bucket_id = 'food-images'$q$, 0);
  n := pg_temp.rows_as(null, $q$select 1 from storage.objects where bucket_id = 'food-images'$q$);
  perform pg_temp.expect('Storage', 'anonymous visitors CANNOT list the bucket', n in (0, -1), 'got ' || n);

  -- ================= C. create_donation =================
  perform pg_temp.expect_as('create_donation', 'donor can publish a donation', donor_a, format(create_tpl, 'P2 bread', 'House 12, Road 5', null, '20'), 'ok:1');
  select id into don1 from public.donations where title = 'P2 bread';
  perform pg_temp.expect('create_donation', 'the donation is owned by the CALLER (id comes from the session)',
    (select donor_id from public.donations where id = don1) = donor_a);
  perform pg_temp.expect('create_donation', 'new donations start as "available"', (select status from public.donations where id = don1) = 'available');
  perform pg_temp.expect('create_donation', 'the private address was saved in the SAME call',
    (select exact_pickup_address from public.donation_private_details where donation_id = don1) = 'House 12, Road 5');
  perform pg_temp.expect('create_donation', 'private notes were saved separately',
    (select additional_private_instructions from public.donation_private_details where donation_id = don1) = 'Side gate');

  perform pg_temp.expect_as('create_donation', 'receiver CANNOT publish', recv_r, format(create_tpl, 'P2 by receiver', 'House 1, Road 1', null, '5'), 'err:42501');
  perform pg_temp.expect_as('create_donation', 'anonymous visitors CANNOT call it', null, format(create_tpl, 'P2 by anon', 'House 1, Road 1', null, '5'), 'err:42501');
  perform pg_temp.expect_as('create_donation', 'zero quantity is refused', donor_a, format(create_tpl, 'P2 zero', 'House 1, Road 1', null, '0'), 'err:23514');
  perform pg_temp.expect_as('create_donation', 'negative quantity is refused', donor_a, format(create_tpl, 'P2 negative', 'House 1, Road 1', null, '-3'), 'err:23514');
  perform pg_temp.expect_as('create_donation', 'a too-short title is refused', donor_a, format(create_tpl, 'ab', 'House 1, Road 1', null, '5'), 'err:23514');

  -- all-or-nothing: the address is invalid, so the listing must NOT be left behind
  perform pg_temp.expect_as('create_donation', 'a bad address makes the whole call fail', donor_a, format(create_tpl, 'P2 atomic', 'abc', null, '5'), 'err:23514');
  perform pg_temp.expect('create_donation', 'ATOMIC: no half-created listing remains after that failure',
    (select count(*) from public.donations where title = 'P2 atomic') = 0);

  -- photo links
  perform pg_temp.expect_as('Photo guard', 'a photo in the donor''s OWN folder is accepted', donor_a, format(create_tpl, 'P2 with photo', 'House 3, Road 3', img_a, '5'), 'ok:1');
  perform pg_temp.expect_as('Photo guard', 'ANOTHER donor''s photo is refused', donor_a, format(create_tpl, 'P2 stolen photo', 'House 3, Road 3', img_b, '5'), 'err:22023');
  perform pg_temp.expect_as('Photo guard', 'an external image link is refused', donor_a, format(create_tpl, 'P2 external', 'House 3, Road 3', 'https://evil.example.com/pixel.png', '5'), 'err:22023');
  perform pg_temp.expect_as('Photo guard', 'a javascript: link is refused', donor_a, format(create_tpl, 'P2 js', 'House 3, Road 3', 'javascript:alert(1)', '5'), 'err:22023');
  perform pg_temp.expect_as('Photo guard', 'the direct-insert route is guarded too', donor_a,
    format($q$insert into public.donations (donor_id, title, description, category, quantity, unit, image_url, public_area, pickup_date, pickup_deadline, storage_condition)
              values (%L, 'P2 direct', 'Direct insert attempt with an outside image.', 'bakery', 1, 'pieces', 'https://evil.example.com/p.png', 'Testville', current_date, now() + interval '2 hours', 'room')$q$, donor_a), 'err:22023');
  select id into don2 from public.donations where title = 'P2 with photo';
  perform pg_temp.expect_as('Photo guard', 'editing image_url to an outside link is refused', donor_a,
    format($q$update public.donations set image_url = 'https://evil.example.com/p.png' where id = %L$q$, don2), 'err:22023');
  perform pg_temp.expect_as('Photo guard', 'editing image_url to another donor''s photo is refused', donor_a,
    format($q$update public.donations set image_url = %L where id = %L$q$, img_b, don2), 'err:22023');
  perform pg_temp.expect_as('Photo guard', 'removing the photo (null) is allowed', donor_a,
    format($q$update public.donations set image_url = null where id = %L$q$, don2), 'ok:1');

  -- ================= D. Privacy of the address =================
  perform pg_temp.expect_rows('Privacy', 'a receiver can see the public listing', recv_r, format($q$select 1 from public.donations where id = %L$q$, don1), 1);
  perform pg_temp.expect_rows('Privacy', 'a receiver CANNOT see ANY private address', recv_r, $q$select 1 from public.donation_private_details$q$, 0);
  perform pg_temp.expect_rows('Privacy', 'another donor CANNOT see the private address', donor_b, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 0);
  perform pg_temp.expect_rows('Privacy', 'the donor can see their own private address', donor_a, format($q$select 1 from public.donation_private_details where donation_id = %L$q$, don1), 1);
  perform pg_temp.expect('Privacy', 'the public donations table still has no address column',
    (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'donations' and column_name ilike '%address%') = 0);

  -- ================= E. What Explore reads =================
  perform pg_temp.expect_rows('Explore query', 'a receiver gets available, not-expired donations (the app''s exact filter)', recv_r,
    format($q$select 1 from public.donations where status = 'available' and pickup_deadline > now() and id = %L$q$, don1), 1);
  perform pg_temp.expect_rows('Explore query', 'donor names load from the safe view', recv_r,
    format($q$select 1 from public.public_donor_profiles where id = %L$q$, donor_a), 1);
  perform pg_temp.expect('Explore query', 'the donor view shows the organisation name',
    (select organization_name from public.public_donor_profiles where id = donor_a) = 'P2 Bakery');

  -- ================= F. update_donation =================
  perform pg_temp.expect_as('update_donation', 'donor can edit their own donation', donor_a,
    format($q$select public.update_donation(p_id => %L, p_title => 'P2 bread (edited)', p_description => 'Edited description for this listing, long enough.',
       p_category => 'bakery', p_quantity => 18, p_unit => 'pieces', p_public_area => 'Testville', p_pickup_date => current_date,
       p_pickup_deadline => now() + interval '4 hours', p_storage_condition => 'refrigerated', p_allergens => 'Gluten', p_pickup_instructions => 'Ring bell',
       p_receiver_preference => 'organizations', p_exact_pickup_address => 'House 99, Road 9', p_private_instructions => null)$q$, don1), 'ok:1');
  perform pg_temp.expect('update_donation', 'public fields were updated',
    (select title = 'P2 bread (edited)' and quantity = 18 and storage_condition = 'refrigerated' and receiver_preference = 'organizations' from public.donations where id = don1));
  perform pg_temp.expect('update_donation', 'the private address was updated in the same call',
    (select exact_pickup_address from public.donation_private_details where donation_id = don1) = 'House 99, Road 9');
  perform pg_temp.expect('update_donation', 'cleared private notes became null', (select additional_private_instructions from public.donation_private_details where donation_id = don1) is null);
  perform pg_temp.expect('update_donation', 'editing never changes the status or the owner',
    (select status = 'available' and donor_id = donor_a from public.donations where id = don1));

  perform pg_temp.expect_as('update_donation', 'another donor CANNOT edit it', donor_b,
    format($q$select public.update_donation(p_id => %L, p_title => 'Hijacked', p_description => 'Hijack attempt description long enough.', p_category => 'bakery', p_quantity => 1, p_unit => 'pieces',
       p_public_area => 'X Town', p_pickup_date => current_date, p_pickup_deadline => now() + interval '2 hours', p_storage_condition => 'room', p_allergens => null,
       p_pickup_instructions => null, p_receiver_preference => 'anyone', p_exact_pickup_address => 'Hijacked 1', p_private_instructions => null)$q$, don1), 'err:P0002');
  perform pg_temp.expect_as('update_donation', 'a receiver CANNOT edit it', recv_r,
    format($q$select public.update_donation(p_id => %L, p_title => 'Hijacked', p_description => 'Hijack attempt description long enough.', p_category => 'bakery', p_quantity => 1, p_unit => 'pieces',
       p_public_area => 'X Town', p_pickup_date => current_date, p_pickup_deadline => now() + interval '2 hours', p_storage_condition => 'room', p_allergens => null,
       p_pickup_instructions => null, p_receiver_preference => 'anyone', p_exact_pickup_address => 'Hijacked 1', p_private_instructions => null)$q$, don1), 'err:P0002');
  perform pg_temp.expect('update_donation', 'the failed edits changed nothing', (select title from public.donations where id = don1) = 'P2 bread (edited)'
    and (select exact_pickup_address from public.donation_private_details where donation_id = don1) = 'House 99, Road 9');
  perform pg_temp.expect_as('update_donation', 'anonymous visitors CANNOT call it', null,
    format($q$select public.update_donation(p_id => %L, p_title => 'x', p_description => 'x', p_category => 'bakery', p_quantity => 1, p_unit => 'pieces', p_public_area => 'x', p_pickup_date => current_date,
       p_pickup_deadline => now() + interval '2 hours', p_storage_condition => 'room', p_allergens => null, p_pickup_instructions => null, p_receiver_preference => 'anyone',
       p_exact_pickup_address => 'x', p_private_instructions => null)$q$, don1), 'err:42501');

  -- cancel, then editing must be refused
  perform pg_temp.expect_as('Cancel', 'donor can cancel their own donation', donor_a, format($q$update public.donations set status = 'cancelled' where id = %L$q$, don2), 'ok:1');
  perform pg_temp.expect_as('Cancel', 'another donor CANNOT cancel it', donor_b, format($q$update public.donations set status = 'cancelled' where id = %L$q$, don1), 'ok:0');
  perform pg_temp.expect_rows('Cancel', 'a cancelled donation disappears from Explore', recv_r,
    format($q$select 1 from public.donations where status = 'available' and pickup_deadline > now() and id = %L$q$, don2), 0);
  perform pg_temp.expect_as('update_donation', 'a cancelled donation can no longer be edited', donor_a,
    format($q$select public.update_donation(p_id => %L, p_title => 'Zombie', p_description => 'Edit attempt on a cancelled donation, long enough.', p_category => 'bakery', p_quantity => 1, p_unit => 'pieces',
       p_public_area => 'X Town', p_pickup_date => current_date, p_pickup_deadline => now() + interval '2 hours', p_storage_condition => 'room', p_allergens => null,
       p_pickup_instructions => null, p_receiver_preference => 'anyone', p_exact_pickup_address => 'Zombie 1', p_private_instructions => null)$q$, don2), 'err:42501');

  -- ================= G. Structure =================
  perform pg_temp.expect('Structure', 'create_donation and update_donation run with the CALLER''s permissions (not security definer)',
    (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
      where ns.nspname = 'public' and p.proname in ('create_donation', 'update_donation') and not p.prosecdef) = 2);
  perform pg_temp.expect('Structure', 'anonymous visitors have no EXECUTE on either function',
    (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
      where ns.nspname = 'public' and p.proname in ('create_donation', 'update_donation') and has_function_privilege('anon', p.oid, 'execute')) = 0);
  perform pg_temp.expect('Structure', 'signed-in users can execute both',
    (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
      where ns.nspname = 'public' and p.proname in ('create_donation', 'update_donation') and has_function_privilege('authenticated', p.oid, 'execute')) = 2);
  perform pg_temp.expect('Structure', 'the photo-link guard trigger is installed on donations',
    exists (select 1 from pg_trigger t where t.tgrelid = 'public.donations'::regclass and t.tgname = 'guard_donation_image' and not t.tgisinternal));
end
$test$;

-- clean up every test row
set storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'food-images' and name like '10000000-0000-0000-0000-%';
delete from auth.users where email like '%@rls-test.foodloop.invalid';
select pg_temp.expect('Cleanup', 'all test data removed',
  (select count(*) from public.profiles where email like '%@rls-test.foodloop.invalid') = 0
  and (select count(*) from public.donations where title like 'P2 %') = 0);

-- RESULT: failures first. Every row should say PASS.
select case when passed then 'PASS' else 'FAIL' end as result, area, check_name, detail
from _p2_results
order by passed, n;
