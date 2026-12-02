-- Trendie: one row per user. Row Level Security means each person can only read/write their own row.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text,
  nyc boolean default true,
  hood text,
  dept text,
  sizes jsonb default '{}'::jsonb,
  budget int,
  styles text[] default '{}',
  shops text[] default '{}',
  avoid text,
  board text,
  pins jsonb default '[]'::jsonb,       -- small thumbnails of uploaded pins
  style_dna jsonb,                      -- saved taste summary, built once from Pinterest
  last_search jsonb,
  cart jsonb default '[]'::jsonb,
  saved jsonb,                          -- ♡ Saved rack (null = never synced; the app uploads the browser copy once)
  outfits jsonb default '[]'::jsonb,    -- saved outfits: [{ id, name, items, total, created_at }]
  avatar jsonb,                         -- Dressing room character: { girl, skin, hair } (Lia, Dec 2)
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Let signed-in users use the profiles table (RLS still limits them to their own row)
grant select, insert, update on public.profiles to authenticated;
revoke all on public.profiles from anon;

-- Dec 1: added after launch (safe to re-run)
alter table public.profiles add column if not exists saved jsonb;
alter table public.profiles add column if not exists outfits jsonb default '[]'::jsonb;
-- Dec 2 (Lia): the Dressing room character. Until this runs, the app keeps the character in the browser only.
alter table public.profiles add column if not exists avatar jsonb;
