-- Key-value store for the Peaches API (state, Strava tokens, OAuth nonces).
-- RLS on with no policies: only the Edge Function (service role) can read or write.
create table if not exists public.peaches_kv (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz
);
alter table public.peaches_kv enable row level security;
