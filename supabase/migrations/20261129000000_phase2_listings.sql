-- =====================================================================================
-- FoodLoop  |  Phase 2: real listings (storage bucket, photo safety, create/edit functions)
-- Run ONCE in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Requires the Phase 1 migration to have been run first. Safe to re-run.
--
-- What this adds:
--   1. A storage bucket "food-images" (public read, 5 MB max, JPG/PNG/WebP only) with policies so
--      only DONOR accounts can upload, and only into a folder named after their own user id.
--   2. A guard so a donation's image_url can only point at a photo in the donor's own folder.
--   3. create_donation()  - saves the public listing AND the private pickup address in ONE
--      transaction (both succeed or neither does), running with the caller's own permissions.
--   4. update_donation()  - the same idea for edits.
-- No new tables. No weakening of any Phase 1 rule.
-- =====================================================================================

begin;

-- -------------------------------------------------------------------------------------
-- 1. Storage bucket for food photos
--    "public" = anyone holding an exact photo URL can view it (that is how <img> works), but nobody
--    can LIST the bucket because there is no public SELECT policy. File names are random UUIDs.
--    The server rejects anything over 5 MB or that is not a JPG/PNG/WebP, whatever the app sends.
-- -------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('food-images', 'food-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "food_images_insert_donor" on storage.objects;
drop policy if exists "food_images_select_own"   on storage.objects;
drop policy if exists "food_images_delete_own"   on storage.objects;

-- Only donors, and only inside their own folder: food-images/<their user id>/<file>
create policy "food_images_insert_donor" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.current_user_role() = 'donor'
  );

-- Needed so a donor can clean up (delete) their own photos. Nobody can browse other people's folders.
create policy "food_images_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "food_images_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
-- No UPDATE policy: photos are replaced by uploading a new file, never overwritten.

-- -------------------------------------------------------------------------------------
-- 2. A donation's image_url must point at a photo in the donor's OWN folder of this bucket.
--    Stops people attaching arbitrary external image links (trackers, offensive images) or
--    another donor's photo. Calls with no user id (SQL editor / service role) are not restricted.
-- -------------------------------------------------------------------------------------
create or replace function public.guard_donation_image()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is null or new.image_url is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.image_url is not distinct from old.image_url then
    return new;
  end if;
  if new.image_url !~ ('^https?://[^/]+/storage/v1/object/public/food-images/' || actor::text || '/[^/]+$') then
    raise exception 'The photo link is not valid. Please upload the photo again.' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_donation_image on public.donations;
create trigger guard_donation_image
  before insert or update of image_url on public.donations
  for each row execute function public.guard_donation_image();

revoke all on function public.guard_donation_image() from public, anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 3. create_donation: public listing + private pickup details, atomically.
--    SECURITY INVOKER (the default, stated explicitly): it runs as the signed-in user, so every
--    Row Level Security policy and column privilege from Phase 1 still applies. It adds no power.
--    The donor id comes from the session (auth.uid()), never from the caller.
-- -------------------------------------------------------------------------------------
create or replace function public.create_donation(
  p_title                text,
  p_description          text,
  p_category             text,
  p_quantity             numeric,
  p_unit                 text,
  p_image_url            text,
  p_public_area          text,
  p_pickup_date          date,
  p_pickup_deadline      timestamptz,
  p_storage_condition    text,
  p_allergens            text,
  p_pickup_instructions  text,
  p_receiver_preference  text,
  p_exact_pickup_address text,
  p_private_instructions text
)
returns uuid
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.donations (
    donor_id, title, description, category, quantity, unit, image_url, public_area,
    pickup_date, pickup_deadline, storage_condition, allergens, pickup_instructions, receiver_preference
  ) values (
    (select auth.uid()),
    btrim(p_title),
    btrim(p_description),
    p_category,
    p_quantity,
    p_unit,
    nullif(btrim(coalesce(p_image_url, '')), ''),
    btrim(p_public_area),
    p_pickup_date,
    p_pickup_deadline,
    p_storage_condition,
    nullif(btrim(coalesce(p_allergens, '')), ''),
    nullif(btrim(coalesce(p_pickup_instructions, '')), ''),
    coalesce(nullif(btrim(coalesce(p_receiver_preference, '')), ''), 'anyone')
  )
  returning id into v_id;

  insert into public.donation_private_details (donation_id, exact_pickup_address, additional_private_instructions)
  values (v_id, btrim(p_exact_pickup_address), nullif(btrim(coalesce(p_private_instructions, '')), ''));

  return v_id;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 4. update_donation: edit a listing and its private details atomically.
--    Same permissions as the caller. Only the donor's own donation, and only while it is still
--    "available" (the Phase 1 guard trigger enforces that). Status is never changed here.
-- -------------------------------------------------------------------------------------
create or replace function public.update_donation(
  p_id                   uuid,
  p_title                text,
  p_description          text,
  p_category             text,
  p_quantity             numeric,
  p_unit                 text,
  p_public_area          text,
  p_pickup_date          date,
  p_pickup_deadline      timestamptz,
  p_storage_condition    text,
  p_allergens            text,
  p_pickup_instructions  text,
  p_receiver_preference  text,
  p_exact_pickup_address text,
  p_private_instructions text
)
returns void
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_rows integer;
begin
  update public.donations set
    title               = btrim(p_title),
    description         = btrim(p_description),
    category            = p_category,
    quantity            = p_quantity,
    unit                = p_unit,
    public_area         = btrim(p_public_area),
    pickup_date         = p_pickup_date,
    pickup_deadline     = p_pickup_deadline,
    storage_condition   = p_storage_condition,
    allergens           = nullif(btrim(coalesce(p_allergens, '')), ''),
    pickup_instructions = nullif(btrim(coalesce(p_pickup_instructions, '')), ''),
    receiver_preference = coalesce(nullif(btrim(coalesce(p_receiver_preference, '')), ''), 'anyone')
  where id = p_id;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Donation not found or not editable.' using errcode = 'P0002';
  end if;

  update public.donation_private_details set
    exact_pickup_address            = btrim(p_exact_pickup_address),
    additional_private_instructions = nullif(btrim(coalesce(p_private_instructions, '')), '')
  where donation_id = p_id;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    insert into public.donation_private_details (donation_id, exact_pickup_address, additional_private_instructions)
    values (p_id, btrim(p_exact_pickup_address), nullif(btrim(coalesce(p_private_instructions, '')), ''));
  end if;
end;
$$;

revoke all on function public.create_donation(text, text, text, numeric, text, text, text, date, timestamptz, text, text, text, text, text, text)
  from public, anon;
revoke all on function public.update_donation(uuid, text, text, text, numeric, text, text, date, timestamptz, text, text, text, text, text, text)
  from public, anon;
grant execute on function public.create_donation(text, text, text, numeric, text, text, text, date, timestamptz, text, text, text, text, text, text)
  to authenticated;
grant execute on function public.update_donation(uuid, text, text, text, numeric, text, text, date, timestamptz, text, text, text, text, text, text)
  to authenticated;

commit;

-- Make the new functions available to the API immediately.
notify pgrst, 'reload schema';
