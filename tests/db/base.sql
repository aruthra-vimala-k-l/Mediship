-- Minimal stand-in for a Supabase project plus the tables as they exist on the prototype database (before the Dec 27 migration).
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), phone text, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant execute on function auth.uid(), storage.foldername(text) to anon, authenticated, service_role;
grant select on auth.users to service_role;
grant all on storage.objects, storage.buckets to authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

create table mediship_requests (
  id text primary key, items jsonb not null, area text not null, has_rx boolean not null default false, total integer not null,
  status text not null default 'open' check (status = any (array['open','held','paid','collected','expired','unmatched','rx_rejected','cancelled'])),
  pharmacy text, pharmacy_distance_km numeric, responded_count integer not null default 0, nearby_count integer not null default 18,
  created_at timestamptz not null default now(), broadcast_ends_at timestamptz not null, pay_by_at timestamptz, hold_min integer, pickup_until timestamptz,
  fulfilment text not null default 'pickup' check (fulfilment = any (array['pickup','delivery'])), delivery_fee integer not null default 0, delivery_partner text,
  rx_image text, rating integer, remarks text, customer_ref text);
create table mediship_offers (id uuid primary key default gen_random_uuid(), request_id text not null references mediship_requests(id), pharmacy text not null,
  distance_km numeric not null, hold_min integer not null, created_at timestamptz not null default now(), unique (request_id, pharmacy));
create table mediship_messages (id bigserial primary key, request_id text not null references mediship_requests(id), sender text not null check (sender in ('customer','pharmacy')),
  body text not null check (char_length(body) between 1 and 500), created_at timestamptz not null default now());
create table mediship_profiles (user_id uuid primary key references auth.users(id) on delete cascade, data jsonb not null default '{}', updated_at timestamptz not null default now());
alter table mediship_requests enable row level security; alter table mediship_offers enable row level security;
alter table mediship_messages enable row level security; alter table mediship_profiles enable row level security;
create policy "mediship create" on mediship_requests for insert to anon, authenticated with check (status = 'open' and pharmacy is null);
create policy "mediship read" on mediship_requests for select to anon, authenticated using (true);
create policy messages_read on mediship_messages for select to public using (true);
create policy offers_read on mediship_offers for select to public using (true);
create policy "own profile read" on mediship_profiles for select to authenticated using (user_id = auth.uid());
create function mediship_confirm_hold(p_id text, p_pharmacy text, p_hold_min integer) returns mediship_requests language sql as $$ select null::mediship_requests $$;
