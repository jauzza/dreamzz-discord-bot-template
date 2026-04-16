-- Dashboard admin users (login stored in DB)
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Insert initial admin: username 'silver', password 'surver2006' (bcrypt hash)
insert into admin_users (username, password_hash)
values (
  'silver',
  '$2b$10$fE9cX2LCaEjH4Dtp2qv2FunINR2SRKxOUEJJzN2U.GhcWw6qOhoqy'
)
on conflict (username) do update set password_hash = excluded.password_hash;
