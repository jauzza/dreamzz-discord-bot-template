-- =============================================================================
-- Supabase: Analytics (custom events) + Admin login
-- Run in SQL Editor. Admin validation = JWT cookie, no extra table.
-- =============================================================================

-- 1) Custom analytics (Dashboard → Analytics tab)
-- ----------------------------------------------
create table if not exists analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  event_data jsonb default '{}',
  path text,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_created_at on analytics_events (created_at desc);
create index if not exists idx_analytics_events_event_name on analytics_events (event_name);
create index if not exists idx_analytics_events_created_name on analytics_events (event_name, created_at desc);


-- 2) Admin user voor dashboard login (username + wachtwoord-hash)
--    (Als de tabel al bestaat met o.a. display_name, gebruik dan alleen het INSERT-blok hieronder.)
-- ---------------------------------------------------------------
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  display_name text,
  created_at timestamptz not null default now()
);

-- Login: username 'silver', wachtwoord 'surver2006', display_name voor weergave
insert into admin_users (username, password_hash, display_name)
values (
  'silver',
  '$2b$10$fE9cX2LCaEjH4Dtp2qv2FunINR2SRKxOUEJJzN2U.GhcWw6qOhoqy',
  'Silver'
)
on conflict (username) do update set
  password_hash = excluded.password_hash,
  display_name = coalesce(admin_users.display_name, excluded.display_name);
