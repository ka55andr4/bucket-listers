-- =========================================================
-- PROFILE PICTURE STORAGE
-- =========================================================

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;


-- Users can upload only inside a folder named with their user ID.
drop policy if exists "Users can upload their own avatar"
on storage.objects;

create policy "Users can upload their own avatar"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);


-- Users can update only avatar files they own.
drop policy if exists "Users can update their own avatar"
on storage.objects;

create policy "Users can update their own avatar"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and owner_id = (select auth.uid()::text)
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);


-- Users can delete only avatar files they own.
drop policy if exists "Users can delete their own avatar"
on storage.objects;

create policy "Users can delete their own avatar"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and owner_id = (select auth.uid()::text)
);


-- =========================================================
-- COMPLETE ONBOARDING
-- Saves the profile and bucket-list choices together.
-- =========================================================

create or replace function public.complete_onboarding(
  p_username text,
  p_city text,
  p_bio text,
  p_avatar_url text,
  p_bucket_item_ids bigint[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_username text := btrim(p_username);
  v_city text := btrim(p_city);
  v_bio text := btrim(p_bio);
  v_requested_count integer;
  v_found_count integer;
begin
  if v_user_id is null then
    raise exception 'You must be signed in.';
  end if;

  if v_username !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception
      'Username must be 3-20 characters and use only letters, numbers, or underscores.';
  end if;

  if char_length(v_city) < 2 or char_length(v_city) > 100 then
    raise exception 'City must be between 2 and 100 characters.';
  end if;

  if char_length(v_bio) > 160 then
    raise exception 'Bio cannot be longer than 160 characters.';
  end if;

  if nullif(btrim(p_avatar_url), '') is null then
    raise exception 'A profile picture is required.';
  end if;

  select count(distinct item_id)::integer
  into v_requested_count
  from unnest(p_bucket_item_ids) as selected(item_id);

  if coalesce(v_requested_count, 0) < 3 then
    raise exception 'Select at least three bucket-list items.';
  end if;

  select count(*)::integer
  into v_found_count
  from public.bucket_items
  where id = any(p_bucket_item_ids);

  if v_found_count <> v_requested_count then
    raise exception 'One or more selected bucket-list items are invalid.';
  end if;

  insert into public.profiles (
    id,
    username,
    city,
    bio,
    avatar_url
  )
  values (
    v_user_id,
    v_username,
    v_city,
    v_bio,
    p_avatar_url
  );

  insert into public.user_bucket_items (
    user_id,
    bucket_item_id
  )
  select
    v_user_id,
    selected.item_id
  from (
    select distinct item_id
    from unnest(p_bucket_item_ids) as chosen(item_id)
  ) as selected;
end;
$$;

revoke all
on function public.complete_onboarding(
  text,
  text,
  text,
  text,
  bigint[]
)
from public;

grant execute
on function public.complete_onboarding(
  text,
  text,
  text,
  text,
  bigint[]
)
to authenticated;