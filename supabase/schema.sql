-- ============================================================================
-- Dayflow OS · Supabase schema
-- Paste this whole file into: Supabase Dashboard → SQL Editor → New query → Run
-- Safe to re-run: every object uses `if not exists` or `drop ... if exists`.
-- ============================================================================

-- 0. Extensions ---------------------------------------------------------------
create extension if not exists pgcrypto;

-- 1. Shared updated_at trigger function --------------------------------------
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 2. Profiles (mirror of auth.users for app-level data) ----------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  display_name  text,
  avatar_url    text,
  timezone      text default 'UTC',
  onboarded_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.tg_set_updated_at();

-- Auto-create a profile row when a new auth user signs up (Google OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Projects ----------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  code        text not null,
  name        text not null,
  summary     text,
  progress    int  not null default 0 check (progress between 0 and 100),
  status      text not null default 'active' check (status in ('active','paused','shipped','archived')),
  due_date    date,
  owner       text,
  tags        text[] not null default '{}',
  thumbnail   text,
  position    int  not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects(user_id);
create index if not exists projects_status_idx  on public.projects(user_id, status);

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.tg_set_updated_at();

-- 4. Goals -------------------------------------------------------------------
create table if not exists public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  cadence       text not null default 'daily' check (cadence in ('daily','weekly','monthly','quarterly')),
  streak        int  not null default 0,
  target        int  not null default 1 check (target > 0),
  current_count int  not null default 0,
  last_checkin  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists goals_user_id_idx on public.goals(user_id);

drop trigger if exists goals_updated_at on public.goals;
create trigger goals_updated_at
  before update on public.goals
  for each row execute function public.tg_set_updated_at();

-- 5. Tasks -------------------------------------------------------------------
create table if not exists public.tasks (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  vector             text not null,
  title              text not null,
  description        text,
  status             text not null default 'pending' check (status in ('pending','in_progress','done','deferred')),
  priority           text not null default 'normal' check (priority in ('critical','high','normal','low')),
  project_id         uuid references public.projects(id) on delete set null,
  goal_id            uuid references public.goals(id) on delete set null,
  start_time         text,                   -- 'HH:MM' local time (schedule only, no TZ semantics)
  end_time           text,
  estimated_minutes  int,
  tags               text[] not null default '{}',
  scheduled_for      date   not null default (now() at time zone 'utc')::date,
  position           int    not null default 0,
  completed_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists tasks_user_id_idx       on public.tasks(user_id);
create index if not exists tasks_scheduled_idx     on public.tasks(user_id, scheduled_for);
create index if not exists tasks_project_id_idx    on public.tasks(project_id);
create index if not exists tasks_status_idx        on public.tasks(user_id, status);

drop trigger if exists tasks_updated_at on public.tasks;
create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.tg_set_updated_at();

-- Auto-stamp completed_at when status flips to done
create or replace function public.tg_tasks_mark_completed()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'done' and (old.status is distinct from 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists tasks_mark_completed on public.tasks;
create trigger tasks_mark_completed
  before update on public.tasks
  for each row execute function public.tg_tasks_mark_completed();

-- 6. Journal entries ---------------------------------------------------------
create table if not exists public.journal_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  entry_date  date not null default (now() at time zone 'utc')::date,
  prompt      text not null,
  response    text not null,
  mood        smallint check (mood between 1 and 5),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists journal_user_date_idx on public.journal_entries(user_id, entry_date desc);

drop trigger if exists journal_updated_at on public.journal_entries;
create trigger journal_updated_at
  before update on public.journal_entries
  for each row execute function public.tg_set_updated_at();

-- 7. Dependency graph nodes --------------------------------------------------
create table if not exists public.dependency_nodes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  label       text not null,
  tier        int  not null default 1,
  status      text not null default 'ready' check (status in ('blocked','active','ready','shipped')),
  depends_on  uuid[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists dep_nodes_user_id_idx on public.dependency_nodes(user_id);

drop trigger if exists dep_nodes_updated_at on public.dependency_nodes;
create trigger dep_nodes_updated_at
  before update on public.dependency_nodes
  for each row execute function public.tg_set_updated_at();

-- 8. Focus sessions (timer history — feeds analytics) ------------------------
create table if not exists public.focus_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  task_id     uuid references public.tasks(id) on delete set null,
  started_at  timestamptz not null default now(),
  ended_at    timestamptz,
  duration_ms bigint not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists focus_sessions_user_idx   on public.focus_sessions(user_id, started_at desc);
create index if not exists focus_sessions_task_idx   on public.focus_sessions(task_id);

-- ============================================================================
-- 9. Row-Level Security
-- Enable on every table and lock each to its owning user.
-- ============================================================================

alter table public.profiles          enable row level security;
alter table public.projects          enable row level security;
alter table public.goals             enable row level security;
alter table public.tasks             enable row level security;
alter table public.journal_entries   enable row level security;
alter table public.dependency_nodes  enable row level security;
alter table public.focus_sessions    enable row level security;

-- Helper: standard owner-only CRUD policy set
-- (We expand it inline per table so the SQL stays obvious when you audit it.)

-- profiles --------------------------------------------------------------------
drop policy if exists "profiles self read"   on public.profiles;
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self read"   on public.profiles for select using (auth.uid() = id);
create policy "profiles self update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- projects --------------------------------------------------------------------
drop policy if exists "projects owner read"   on public.projects;
drop policy if exists "projects owner insert" on public.projects;
drop policy if exists "projects owner update" on public.projects;
drop policy if exists "projects owner delete" on public.projects;
create policy "projects owner read"   on public.projects for select using (auth.uid() = user_id);
create policy "projects owner insert" on public.projects for insert with check (auth.uid() = user_id);
create policy "projects owner update" on public.projects for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "projects owner delete" on public.projects for delete using (auth.uid() = user_id);

-- goals -----------------------------------------------------------------------
drop policy if exists "goals owner read"   on public.goals;
drop policy if exists "goals owner insert" on public.goals;
drop policy if exists "goals owner update" on public.goals;
drop policy if exists "goals owner delete" on public.goals;
create policy "goals owner read"   on public.goals for select using (auth.uid() = user_id);
create policy "goals owner insert" on public.goals for insert with check (auth.uid() = user_id);
create policy "goals owner update" on public.goals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals owner delete" on public.goals for delete using (auth.uid() = user_id);

-- tasks -----------------------------------------------------------------------
drop policy if exists "tasks owner read"   on public.tasks;
drop policy if exists "tasks owner insert" on public.tasks;
drop policy if exists "tasks owner update" on public.tasks;
drop policy if exists "tasks owner delete" on public.tasks;
create policy "tasks owner read"   on public.tasks for select using (auth.uid() = user_id);
create policy "tasks owner insert" on public.tasks for insert with check (auth.uid() = user_id);
create policy "tasks owner update" on public.tasks for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks owner delete" on public.tasks for delete using (auth.uid() = user_id);

-- journal ---------------------------------------------------------------------
drop policy if exists "journal owner read"   on public.journal_entries;
drop policy if exists "journal owner insert" on public.journal_entries;
drop policy if exists "journal owner update" on public.journal_entries;
drop policy if exists "journal owner delete" on public.journal_entries;
create policy "journal owner read"   on public.journal_entries for select using (auth.uid() = user_id);
create policy "journal owner insert" on public.journal_entries for insert with check (auth.uid() = user_id);
create policy "journal owner update" on public.journal_entries for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "journal owner delete" on public.journal_entries for delete using (auth.uid() = user_id);

-- dependency nodes ------------------------------------------------------------
drop policy if exists "dep_nodes owner read"   on public.dependency_nodes;
drop policy if exists "dep_nodes owner insert" on public.dependency_nodes;
drop policy if exists "dep_nodes owner update" on public.dependency_nodes;
drop policy if exists "dep_nodes owner delete" on public.dependency_nodes;
create policy "dep_nodes owner read"   on public.dependency_nodes for select using (auth.uid() = user_id);
create policy "dep_nodes owner insert" on public.dependency_nodes for insert with check (auth.uid() = user_id);
create policy "dep_nodes owner update" on public.dependency_nodes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dep_nodes owner delete" on public.dependency_nodes for delete using (auth.uid() = user_id);

-- focus sessions --------------------------------------------------------------
drop policy if exists "focus owner read"   on public.focus_sessions;
drop policy if exists "focus owner insert" on public.focus_sessions;
drop policy if exists "focus owner update" on public.focus_sessions;
drop policy if exists "focus owner delete" on public.focus_sessions;
create policy "focus owner read"   on public.focus_sessions for select using (auth.uid() = user_id);
create policy "focus owner insert" on public.focus_sessions for insert with check (auth.uid() = user_id);
create policy "focus owner update" on public.focus_sessions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "focus owner delete" on public.focus_sessions for delete using (auth.uid() = user_id);

-- ============================================================================
-- 10. Realtime (optional — lets the client subscribe to live changes)
-- ============================================================================
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.projects;
alter publication supabase_realtime add table public.goals;
alter publication supabase_realtime add table public.journal_entries;
alter publication supabase_realtime add table public.dependency_nodes;
alter publication supabase_realtime add table public.focus_sessions;
