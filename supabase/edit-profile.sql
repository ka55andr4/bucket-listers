-- =========================================================
-- EDIT PROFILE AND BUCKET LIST
-- =========================================================

create or replace function public.update_profile_and_bucket_list(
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

  update public.profiles
  set
    username = v_username,
    city = v_city,
    bio = v_bio,
    avatar_url = p_avatar_url
  where id = v_user_id;

  if not found then
    raise exception 'Profile not found.';
  end if;

  delete from public.user_bucket_items
  where user_id = v_user_id;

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
on function public.update_profile_and_bucket_list(
  text,
  text,
  text,
  text,
  bigint[]
)
from public;

grant execute
on function public.update_profile_and_bucket_list(
  text,
  text,
  text,
  text,
  bigint[]
)
to authenticated;