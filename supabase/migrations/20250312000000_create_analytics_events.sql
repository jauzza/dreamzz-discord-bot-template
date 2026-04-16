-- Custom analytics events (tracked from frontend alongside Vercel Analytics)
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

comment on table analytics_events is 'Custom frontend events (pricing session, plan hover, etc.) for internal analytics';
