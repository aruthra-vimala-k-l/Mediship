-- Applied to project MediShip on 2026-12-23 via the Supabase connector.
alter table mediship_requests add column if not exists customer_ref text;
create index if not exists mediship_requests_customer_ref_idx on mediship_requests (customer_ref, created_at desc);

create or replace function mediship_sweep() returns void language sql as $$
  update mediship_requests r set status = 'unmatched'
   where status = 'open' and (
     (now() > broadcast_ends_at and not exists (select 1 from mediship_offers o where o.request_id = r.id))
     or now() > created_at + interval '10 minutes');
  update mediship_requests set status = 'expired' where status = 'held' and now() > pay_by_at;
  -- prescription photos are not kept past a day
  update mediship_requests set rx_image = null where rx_image is not null and created_at < now() - interval '24 hours';
  -- anonymous requests go after a day; requests that belong to an account stay as order history
  delete from mediship_requests where customer_ref is null and created_at < now() - interval '24 hours';
$$;

-- Cross-device profile sync. Only usable with a real signed-in Supabase user (phone OTP or Google).
create table if not exists mediship_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table mediship_profiles enable row level security;
create policy "own profile read" on mediship_profiles for select to authenticated using (user_id = auth.uid());
create policy "own profile insert" on mediship_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "own profile update" on mediship_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
