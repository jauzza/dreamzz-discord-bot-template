-- =============================================================================
-- Supabase: run this in SQL Editor for all new features (timer, analytics, admin)
-- =============================================================================

-- 1) Sale timer (homepage countdown)
-- ----------------------------------
create table if not exists timer_settings (
  id int primary key default 1,
  end_time bigint not null
);

-- Optional: set initial timer to 48 hours from now (milliseconds)
-- insert into timer_settings (id, end_time) values (1, extract(epoch from now() + interval '48 hours') * 1000::bigint)
-- on conflict (id) do nothing;


-- 2) Custom analytics events (dashboard Analytics tab)
-- ---------------------------------------------------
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


-- 3) Dashboard admin login (username + hashed password in DB)
-- -----------------------------------------------------------
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Admin: username 'silver', password 'surver2006'
insert into admin_users (username, password_hash)
values (
  'silver',
  '$2b$10$fE9cX2LCaEjH4Dtp2qv2FunINR2SRKxOUEJJzN2U.GhcWw6qOhoqy'
)
on conflict (username) do update set password_hash = excluded.password_hash;
