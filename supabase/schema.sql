-- =========================================================
-- BUCKET LISTERS DATABASE
-- =========================================================

-- ---------------------------------------------------------
-- 1. PROFILES
-- One profile belongs to one authenticated Supabase user.
-- ---------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null
    check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  city text not null
    check (char_length(city) between 2 and 100),
  bio text not null default ''
    check (char_length(bio) <= 160),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Usernames are unique even if capitalization is different.
-- Example: Kassandra and kassandra cannot both exist.
create unique index profiles_username_lower_idx
on public.profiles (lower(username));


-- ---------------------------------------------------------
-- 2. AVAILABLE BUCKET-LIST ITEMS
-- These standardized choices make matching easier.
-- ---------------------------------------------------------

create table public.bucket_items (
  id bigint generated always as identity primary key,
  title text not null unique,
  category text not null,
  created_at timestamptz not null default now()
);


-- ---------------------------------------------------------
-- 3. EACH USER'S BUCKET LIST
-- Connects users to the items they selected.
-- ---------------------------------------------------------

create table public.user_bucket_items (
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  bucket_item_id bigint not null
    references public.bucket_items(id) on delete cascade,
  selected_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, bucket_item_id)
);

create index user_bucket_items_item_idx
on public.user_bucket_items (bucket_item_id);


-- ---------------------------------------------------------
-- 4. SWIPES
-- liked = true means heart
-- liked = false means pass
-- ---------------------------------------------------------

create table public.swipes (
  swiper_id uuid not null
    references public.profiles(id) on delete cascade,
  swiped_id uuid not null
    references public.profiles(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (swiper_id, swiped_id),
  check (swiper_id <> swiped_id)
);


-- ---------------------------------------------------------
-- 5. MATCHES
-- Created automatically when two users heart each other.
-- ---------------------------------------------------------

create table public.matches (
  id bigint generated always as identity primary key,
  user_one uuid not null
    references public.profiles(id) on delete cascade,
  user_two uuid not null
    references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_one, user_two),
  check (user_one <> user_two)
);

create index matches_user_one_idx
on public.matches (user_one);

create index matches_user_two_idx
on public.matches (user_two);


-- ---------------------------------------------------------
-- 6. MESSAGES
-- Messages can only belong to an existing match.
-- ---------------------------------------------------------

create table public.messages (
  id bigint generated always as identity primary key,
  match_id bigint not null
    references public.matches(id) on delete cascade,
  sender_id uuid not null
    references public.profiles(id) on delete cascade,
  content text not null
    check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_match_created_idx
on public.messages (match_id, created_at);


-- =========================================================
-- AUTOMATIC FUNCTIONS
-- =========================================================

-- Automatically update profiles.updated_at.
create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger update_profile_timestamp
before update on public.profiles
for each row
execute function public.set_profile_updated_at();


-- Automatically create a match after a mutual heart.
create or replace function public.create_mutual_match()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.liked = true and exists (
    select 1
    from public.swipes
    where swiper_id = new.swiped_id
      and swiped_id = new.swiper_id
      and liked = true
  ) then
    insert into public.matches (user_one, user_two)
    values (
      least(new.swiper_id, new.swiped_id),
      greatest(new.swiper_id, new.swiped_id)
    )
    on conflict (user_one, user_two) do nothing;
  end if;

  return new;
end;
$$;

create trigger create_match_after_swipe
after insert or update of liked on public.swipes
for each row
when (new.liked = true)
execute function public.create_mutual_match();


-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

alter table public.profiles enable row level security;
alter table public.bucket_items enable row level security;
alter table public.user_bucket_items enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;


-- ---------------------------------------------------------
-- PROFILE POLICIES
-- ---------------------------------------------------------

create policy "Signed-in users can view profiles"
on public.profiles
for select
to authenticated
using (true);

create policy "Users can create their own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);


-- ---------------------------------------------------------
-- BUCKET ITEM POLICIES
-- ---------------------------------------------------------

create policy "Signed-in users can view bucket items"
on public.bucket_items
for select
to authenticated
using (true);


-- ---------------------------------------------------------
-- USER BUCKET-LIST POLICIES
-- ---------------------------------------------------------

create policy "Signed-in users can view bucket lists"
on public.user_bucket_items
for select
to authenticated
using (true);

create policy "Users can add their own bucket items"
on public.user_bucket_items
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own bucket items"
on public.user_bucket_items
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can remove their own bucket items"
on public.user_bucket_items
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ---------------------------------------------------------
-- SWIPE POLICIES
-- Users cannot see hearts sent to them unless they match.
-- ---------------------------------------------------------

create policy "Users can view their own swipes"
on public.swipes
for select
to authenticated
using ((select auth.uid()) = swiper_id);

create policy "Users can create their own swipes"
on public.swipes
for insert
to authenticated
with check ((select auth.uid()) = swiper_id);

create policy "Users can update their own swipes"
on public.swipes
for update
to authenticated
using ((select auth.uid()) = swiper_id)
with check ((select auth.uid()) = swiper_id);

create policy "Users can delete their own swipes"
on public.swipes
for delete
to authenticated
using ((select auth.uid()) = swiper_id);


-- ---------------------------------------------------------
-- MATCH POLICIES
-- ---------------------------------------------------------

create policy "Users can view their matches"
on public.matches
for select
to authenticated
using (
  (select auth.uid()) = user_one
  or
  (select auth.uid()) = user_two
);


-- ---------------------------------------------------------
-- MESSAGE POLICIES
-- ---------------------------------------------------------

create policy "Match participants can view messages"
on public.messages
for select
to authenticated
using (
  exists (
    select 1
    from public.matches
    where public.matches.id = public.messages.match_id
      and (
        public.matches.user_one = (select auth.uid())
        or
        public.matches.user_two = (select auth.uid())
      )
  )
);

create policy "Match participants can send messages"
on public.messages
for insert
to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
    from public.matches
    where public.matches.id = public.messages.match_id
      and (
        public.matches.user_one = (select auth.uid())
        or
        public.matches.user_two = (select auth.uid())
      )
  )
);


-- =========================================================
-- STARTER BUCKET-LIST ITEMS
-- =========================================================

insert into public.bucket_items (title, category)
values
  ('See the Northern Lights', 'Travel'),
  ('Visit Japan', 'Travel'),
  ('Visit Paris', 'Travel'),
  ('Take a cross-country road trip', 'Travel'),
  ('Travel somewhere alone', 'Travel'),
  ('Visit a national park', 'Travel'),
  ('See the Grand Canyon', 'Travel'),
  ('Go on an African safari', 'Travel'),

  ('Go skydiving', 'Adventure'),
  ('Go bungee jumping', 'Adventure'),
  ('Ride in a hot-air balloon', 'Adventure'),
  ('Learn to surf', 'Adventure'),
  ('Go scuba diving', 'Adventure'),
  ('Go ziplining', 'Adventure'),
  ('Climb a mountain', 'Adventure'),
  ('Go camping under the stars', 'Adventure'),

  ('Take a pottery class', 'Creative'),
  ('Write a book', 'Creative'),
  ('Learn photography', 'Creative'),
  ('Paint a mural', 'Creative'),
  ('Learn to play an instrument', 'Creative'),
  ('Attend a music festival', 'Creative'),

  ('Run a 5K', 'Fitness'),
  ('Learn to snowboard', 'Fitness'),
  ('Try rock climbing', 'Fitness'),
  ('Complete a hiking challenge', 'Fitness'),

  ('Learn another language', 'Learning'),
  ('Take a cooking class', 'Learning'),
  ('Read 100 books', 'Learning'),
  ('Learn how to dance', 'Learning'),

  ('Volunteer for a meaningful cause', 'Community'),
  ('Start a community garden', 'Community'),
  ('Complete a zero-waste month', 'Community'),
  ('Build a small business', 'Personal')
on conflict (title) do nothing;