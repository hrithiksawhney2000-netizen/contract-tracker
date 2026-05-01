-- Run this entire file in Supabase SQL Editor

-- 1. profiles table (extends auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  role text not null default 'user', -- 'admin' | 'user'
  created_at timestamptz default now()
);

-- 2. daily_entries table
create table public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  entry_date date not null,
  item_key text not null,
  is_checked boolean not null default false,
  hours_value numeric,
  updated_at timestamptz default now(),
  unique(user_id, entry_date, item_key)
);

-- 3. Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.daily_entries enable row level security;

-- 4. Profiles policies
create policy "Authenticated users can read profiles"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 5. Daily entries policies
create policy "Users can read own entries"
  on public.daily_entries for select
  using (auth.uid() = user_id);

create policy "Admins can read all entries"
  on public.daily_entries for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Users can insert own entries"
  on public.daily_entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update own entries"
  on public.daily_entries for update
  using (auth.uid() = user_id);

create policy "Users can delete own entries"
  on public.daily_entries for delete
  using (auth.uid() = user_id);

-- 6. Auto-create profile when a new auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'user')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
