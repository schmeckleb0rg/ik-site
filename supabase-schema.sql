-- ============================================================
-- Ian Korer Personal Site — Supabase Schema
-- Run this in the Supabase SQL Editor to create all tables
-- ============================================================

-- Enable UUID extension (already enabled on Supabase by default)
-- create extension if not exists "pgcrypto";

-- ─── Expenses ────────────────────────────────────────────────────────────────
create table if not exists expenses (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  category    text not null,
  description text not null default '',
  vendor      text,
  amount      numeric(10,2) not null default 0,
  notes       text,
  created_at  timestamptz not null default now()
);

-- ─── To-Do Lists ─────────────────────────────────────────────────────────────
create table if not exists todo_lists (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  color      text not null default '#1a2035',
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists todo_items (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid not null references todo_lists(id) on delete cascade,
  text       text not null,
  completed  boolean not null default false,
  position   integer not null default 0,
  due_date   date,
  created_at timestamptz not null default now()
);

-- ─── Canvas Objects (Projects & Ideas) ───────────────────────────────────────
create table if not exists canvas_objects (
  id           uuid primary key default gen_random_uuid(),
  canvas       text not null check (canvas in ('projects', 'ideas')),
  type         text not null check (type in ('card', 'photo', 'note', 'list')),
  title        text,
  body         text,
  storage_path text,
  list_items   jsonb,
  color        text,
  position_x   float not null default 100,
  position_y   float not null default 100,
  width        float not null default 220,
  height       float not null default 150,
  project_id   uuid references canvas_objects(id) on delete set null,
  created_at   timestamptz not null default now()
);

create table if not exists canvas_threads (
  id             uuid primary key default gen_random_uuid(),
  canvas         text not null check (canvas in ('projects', 'ideas')),
  from_object_id uuid not null references canvas_objects(id) on delete cascade,
  to_object_id   uuid not null references canvas_objects(id) on delete cascade,
  label          text,
  created_at     timestamptz not null default now()
);

-- ─── Contacts ────────────────────────────────────────────────────────────────
create table if not exists contacts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  title      text,
  company    text,
  email      text,
  phone      text,
  notes      text,
  priority   boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── Reminders ───────────────────────────────────────────────────────────────
create table if not exists reminders (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text,
  remind_at  timestamptz,
  completed  boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── Row Level Security (RLS) ─────────────────────────────────────────────────
-- Since this is a single-user app accessed via anon key, disable RLS for simplicity.
-- If you want to lock down via service role instead, enable RLS + policies.

alter table expenses        disable row level security;
alter table todo_lists      disable row level security;
alter table todo_items      disable row level security;
alter table canvas_objects  disable row level security;
alter table canvas_threads  disable row level security;
alter table contacts        disable row level security;
alter table reminders       disable row level security;

-- ─── Portfolio Entries ──────────────────────────────────────────────────────────
create table if not exists portfolio_entries (
  id            text primary key,
  company       text not null,
  title         text not null,
  role          text not null,
  industry      text not null default '',
  engagement    text not null,
  start_year    integer not null,
  start_month   integer default 1,
  end_year      integer,
  end_month     integer default 12,
  ongoing       boolean not null default false,
  region        text not null default '',
  location      text not null default '',
  location_lat  double precision,
  location_lng  double precision,
  clients       text[] not null default '{}',
  skills        text[] not null default '{}',
  description   text not null default '',
  highlights    text[] not null default '{}',
  tools         text[] not null default '{}',
  company_site  text not null default '',
  portfolio_url text not null default '',
  shape         text not null default 'square'
                check (shape in ('square','wide','vertical','banner')),
  logo          text not null default '',
  case_data     jsonb not null default '{}'::jsonb,
  updated_at    bigint not null default (extract(epoch from now()) * 1000)::bigint,
  -- Education-specific fields (nested programs: [{subSchool, majors[], minors[]}])
  programs      jsonb default '[]'::jsonb,
  -- Group multiple roles at the same company
  company_group text default null,
  -- Per-shape logo placement: { square: {scale,x,y}, wide: {…}, … }
  logo_styles   jsonb default '{}'::jsonb,
  -- Subprojects within an entry
  subprojects   jsonb default '[]'::jsonb,
  -- Entry-level media items
  media         jsonb default '[]'::jsonb
);

-- ─── Portfolio Settings (single row) ────────────────────────────────────────────
create table if not exists portfolio_settings (
  id          integer primary key default 1 check (id = 1),
  site_name   text not null default 'Ian Korer',
  tagline     text not null default '',
  engagement  jsonb not null default '[]'::jsonb,
  skills      jsonb not null default '[]'::jsonb,
  profile     jsonb not null default '{}'::jsonb,
  updated_at  bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table portfolio_entries  disable row level security;
alter table portfolio_settings disable row level security;

-- ─── Pageviews (Analytics) ──────────────────────────────────────────────────────
create table if not exists pageviews (
  id            uuid primary key default gen_random_uuid(),
  path          text not null,
  referrer      text,
  screen_width  integer,
  visitor_hash  text not null,
  duration_ms   integer,
  created_at    timestamptz not null default now()
);

create index if not exists idx_pageviews_created_at on pageviews(created_at);
create index if not exists idx_pageviews_visitor_hash on pageviews(visitor_hash);

alter table pageviews disable row level security;

-- ─── Storage Buckets ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('canvas-images', 'canvas-images', true)
on conflict do nothing;
insert into storage.buckets (id, name, public) values ('portfolio-uploads', 'portfolio-uploads', true)
on conflict do nothing;

-- ─── Migration: Add new columns to existing portfolio_entries table ───────────────
-- Run these if the table already exists and you need to add the new columns:
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS start_month integer default 1;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS end_month integer default 12;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS location_lat double precision;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS location_lng double precision;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS programs jsonb default '[]'::jsonb;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS company_group text default null;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS logo_styles jsonb default '{}'::jsonb;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS subprojects jsonb default '[]'::jsonb;
-- ALTER TABLE portfolio_entries ADD COLUMN IF NOT EXISTS media jsonb default '[]'::jsonb;
