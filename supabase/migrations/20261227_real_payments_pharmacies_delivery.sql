-- Sortit: real payments, delivery and pharmacy onboarding, and row-level security that needs a signed-in user.
-- NOT applied to any project yet. Apply it to a fresh or test project first (see supabase/README.md).
--
-- Three switches live in mediship_config. They default to 'false' (secure). A throwaway demo project can set them
-- to 'true' so the open prototype behaviour keeps working there:
--   demo_payments     mediship_pay() works without a gateway (pretend payment)
--   demo_pharmacies   any pharmacy name may make offers, no approval needed
--   demo_open_access  requests are readable and changeable without signing in (the old prototype rules)

-- ---------------------------------------------------------------------------------------------
-- Config and helpers
create table if not exists mediship_config (key text primary key, value text not null);
alter table mediship_config enable row level security;  -- no policies: only security-definer functions read it
insert into mediship_config (key, value) values
  ('demo_payments', 'false'), ('demo_pharmacies', 'false'), ('demo_open_access', 'false'),
  ('platform_fee_inr', '15'), ('delivery_fee_inr', '40'), ('match_radius_km', '5')
on conflict (key) do nothing;

create or replace function mediship_flag(k text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true' from mediship_config where key = k), false)
$$;
create or replace function mediship_num(k text, d int) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select value::int from mediship_config where key = k), d)
$$;

create table if not exists mediship_admins (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());
alter table mediship_admins enable row level security;
create or replace function mediship_is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from mediship_admins where user_id = auth.uid())
$$;

-- ---------------------------------------------------------------------------------------------
-- Pharmacies: registration, licence, approval
create table if not exists mediship_pharmacies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  owner_name text not null check (char_length(owner_name) between 2 and 80),
  phone text,
  address text not null check (char_length(address) between 5 and 300),
  city text not null,
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  lat double precision, lng double precision,
  licence_no text not null check (char_length(licence_no) between 5 and 40),        -- retail drug licence (Form 20/21)
  licence_state text not null,
  licence_valid_until date not null,
  licence_doc_path text,                                                              -- private storage object
  pharmacist_name text not null,                                                      -- registered pharmacist on duty
  pharmacist_reg_no text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  reject_reason text,
  reviewed_by uuid, reviewed_at timestamptz,
  is_simulated boolean not null default false,                                        -- test accounts run by the simulator
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index if not exists mediship_pharmacies_licence_uq on mediship_pharmacies (upper(licence_no), upper(licence_state));
alter table mediship_pharmacies enable row level security;
create policy pharm_read_own on mediship_pharmacies for select to authenticated using (user_id = auth.uid());
create policy pharm_read_admin on mediship_pharmacies for select to authenticated using (mediship_is_admin());
create policy pharm_insert_own on mediship_pharmacies for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and not is_simulated and reviewed_by is null and reject_reason is null);
create policy pharm_update_own on mediship_pharmacies for update to authenticated
  using (user_id = auth.uid() and status in ('pending', 'rejected')) with check (user_id = auth.uid() and status = 'pending');
-- A pharmacy may edit only its own application fields; status, review fields and the simulator flag are not theirs.
revoke insert, update on mediship_pharmacies from authenticated, anon;
grant insert (user_id, name, owner_name, phone, address, city, pincode, lat, lng, licence_no, licence_state, licence_valid_until, licence_doc_path, pharmacist_name, pharmacist_reg_no)
  on mediship_pharmacies to authenticated;
grant update (name, owner_name, phone, address, city, pincode, lat, lng, licence_no, licence_state, licence_valid_until, licence_doc_path, pharmacist_name, pharmacist_reg_no, status, updated_at)
  on mediship_pharmacies to authenticated;

-- The signed-in user's approved pharmacy. A lapsed licence stops offers even before an admin acts.
create or replace function mediship_my_pharmacy_name() returns text language sql stable security definer set search_path = public as $$
  select name from mediship_pharmacies where user_id = auth.uid() and status = 'approved' and licence_valid_until >= current_date
$$;

create or replace function mediship_my_pharmacy_id() returns uuid language sql stable security definer set search_path = public as $$
  select id from mediship_pharmacies where user_id = auth.uid() and status = 'approved' and licence_valid_until >= current_date
$$;
-- Two live pharmacies may not share a display name (customers would not be able to tell them apart).
create unique index if not exists mediship_pharmacies_name_approved_uq on mediship_pharmacies (lower(btrim(name))) where status = 'approved';

create or replace function mediship_review_pharmacy(p_id uuid, p_status text, p_reason text default null) returns mediship_pharmacies
language plpgsql security definer set search_path = public as $$
declare r mediship_pharmacies;
begin
  if not mediship_is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_status not in ('approved', 'rejected', 'suspended', 'pending') then raise exception 'bad status'; end if;
  if p_status in ('rejected', 'suspended') and coalesce(btrim(p_reason), '') = '' then raise exception 'a reason is required'; end if;
  if p_status = 'approved' and exists (select 1 from mediship_pharmacies where id = p_id and (lat is null or lng is null or licence_doc_path is null or licence_valid_until < current_date)) then
    raise exception 'cannot approve: location, licence document and a valid licence date are required';
  end if;
  update mediship_pharmacies set status = p_status, reject_reason = case when p_status in ('rejected', 'suspended') then left(p_reason, 300) else null end,
         reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
   where id = p_id returning * into r;
  return r;
end $$;

-- Licence documents: private bucket, each user writes only inside their own folder, admins can read all.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pharmacy-licences', 'pharmacy-licences', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;
create policy lic_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'pharmacy-licences' and (storage.foldername(name))[1] = auth.uid()::text);
create policy lic_update on storage.objects for update to authenticated
  using (bucket_id = 'pharmacy-licences' and (storage.foldername(name))[1] = auth.uid()::text);
create policy lic_read on storage.objects for select to authenticated
  using (bucket_id = 'pharmacy-licences' and ((storage.foldername(name))[1] = auth.uid()::text or mediship_is_admin()));

-- ---------------------------------------------------------------------------------------------
-- Requests: signed-in customers see their own, approved pharmacies see open ones and their own held orders.
alter table mediship_requests add column if not exists lat double precision;
alter table mediship_requests add column if not exists lng double precision;
alter table mediship_requests add column if not exists needs_refund boolean not null default false;
-- Ownership is bound to the pharmacy account, never to its display name.
alter table mediship_requests add column if not exists pharmacy_id uuid;
alter table mediship_offers add column if not exists pharmacy_id uuid;

create or replace function mediship_owns(p_id text) returns boolean language sql stable security definer set search_path = public as $$
  select mediship_flag('demo_open_access') or exists (select 1 from mediship_requests where id = p_id and customer_ref = auth.uid()::text)
$$;

create or replace function mediship_km(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision) returns numeric
language sql immutable as $$
  select round((6371 * 2 * asin(least(1, sqrt(power(sin(radians(b_lat - a_lat) / 2), 2)
    + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2)))))::numeric, 1)
$$;

-- Is this order held by the signed-in approved pharmacy?
create or replace function mediship_pharmacy_has(p_id text) returns boolean language sql stable security definer set search_path = public as $$
  select mediship_my_pharmacy_id() is not null and exists (select 1 from mediship_requests where id = p_id and pharmacy_id = mediship_my_pharmacy_id())
$$;

-- What a pharmacy is allowed to see of a request: no account id, location rounded to ~1 km.
create or replace function mediship_pharmacy_view(r mediship_requests) returns jsonb language sql immutable as $$
  select (to_jsonb(r) - 'customer_ref' - 'lat' - 'lng') || jsonb_build_object('lat', round(r.lat::numeric, 2), 'lng', round(r.lng::numeric, 2))
$$;

-- Open requests near the signed-in approved pharmacy (inside the match radius).
create or replace function mediship_pharmacy_open() returns setof jsonb language sql stable security definer set search_path = public as $$
  select mediship_pharmacy_view(r) from mediship_requests r
   where r.status = 'open' and now() < r.broadcast_ends_at and (
     mediship_flag('demo_pharmacies') or exists (
       select 1 from mediship_pharmacies p where p.user_id = auth.uid() and p.status = 'approved' and p.licence_valid_until >= current_date
         and p.lat is not null and r.lat is not null and mediship_km(r.lat, r.lng, p.lat, p.lng) <= mediship_num('match_radius_km', 5)))
   order by r.created_at desc
$$;
create or replace function mediship_pharmacy_held(p_pharmacy text default null) returns setof jsonb language sql stable security definer set search_path = public as $$
  select mediship_pharmacy_view(r) from mediship_requests r
   where r.status in ('held', 'paid') and case when mediship_flag('demo_pharmacies') then r.pharmacy = p_pharmacy else (mediship_my_pharmacy_id() is not null and r.pharmacy_id = mediship_my_pharmacy_id()) end
$$;
create or replace function mediship_pharmacy_request(p_id text) returns jsonb language sql stable security definer set search_path = public as $$
  select mediship_pharmacy_view(r) from mediship_requests r where r.id = p_id and (
    (r.status = 'open' and (mediship_flag('demo_pharmacies') or exists (
       select 1 from mediship_pharmacies p where p.user_id = auth.uid() and p.status = 'approved' and p.licence_valid_until >= current_date
         and p.lat is not null and r.lat is not null and mediship_km(r.lat, r.lng, p.lat, p.lng) <= mediship_num('match_radius_km', 5))))
    or mediship_pharmacy_has(r.id))
$$;

-- Prescription photos live in a private bucket and are shared only while a pharmacy is deciding or holding the order.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rx-images', 'rx-images', false, 3145728, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;
create or replace function mediship_can_read_rx(p_path text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from mediship_requests r where r.rx_image = 'storage:' || p_path and (
      r.customer_ref = auth.uid()::text
      or mediship_pharmacy_has(r.id)
      or (r.status = 'open' and exists (
           select 1 from mediship_pharmacies p where p.user_id = auth.uid() and p.status = 'approved' and p.licence_valid_until >= current_date
             and p.lat is not null and r.lat is not null and mediship_km(r.lat, r.lng, p.lat, p.lng) <= mediship_num('match_radius_km', 5)))))
$$;
create policy rx_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'rx-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy rx_read on storage.objects for select to authenticated
  using (bucket_id = 'rx-images' and ((storage.foldername(name))[1] = auth.uid()::text or mediship_can_read_rx(name)));

drop policy if exists "mediship create" on mediship_requests;
drop policy if exists "mediship read" on mediship_requests;
drop policy if exists "messages_read" on mediship_messages;
drop policy if exists "offers_read" on mediship_offers;

create policy req_read_owner on mediship_requests for select to authenticated using (customer_ref = auth.uid()::text);
-- Pharmacies get NO direct read on this table (it holds the customer's account id and exact location).
-- They use mediship_pharmacy_open() / mediship_pharmacy_held() / mediship_pharmacy_request(), which hide both.
create policy req_read_demo on mediship_requests for select to anon, authenticated using (mediship_flag('demo_open_access'));
create policy req_insert_owner on mediship_requests for insert to authenticated
  with check (customer_ref = auth.uid()::text and status = 'open' and pharmacy is null and lat is not null and lng is not null
              and (rx_image is null or rx_image like 'storage:' || auth.uid()::text || '/%'));
create policy req_insert_demo on mediship_requests for insert to anon, authenticated
  with check (mediship_flag('demo_open_access') and status = 'open' and pharmacy is null);

create policy offers_read on mediship_offers for select to anon, authenticated using (
  mediship_flag('demo_open_access') or (pharmacy_id is not null and pharmacy_id = mediship_my_pharmacy_id())
  or exists (select 1 from mediship_requests r where r.id = request_id and r.customer_ref = auth.uid()::text));
create policy messages_read on mediship_messages for select to anon, authenticated using (
  mediship_flag('demo_open_access')
  or mediship_pharmacy_has(request_id)
  or exists (select 1 from mediship_requests r where r.id = request_id and r.customer_ref = auth.uid()::text));

-- Customer's delivery details stay out of the requests table: only the owner and the delivery function (service role) can read them.
create table if not exists mediship_delivery_details (
  request_id text primary key references mediship_requests(id) on delete cascade,
  contact_name text not null, contact_phone text not null check (contact_phone ~ '^[6-9][0-9]{9}$'),
  address text not null, lat double precision not null, lng double precision not null,
  created_at timestamptz not null default now()
);
alter table mediship_delivery_details enable row level security;
create policy dd_read_owner on mediship_delivery_details for select to authenticated
  using (exists (select 1 from mediship_requests r where r.id = request_id and r.customer_ref = auth.uid()::text));

-- ---------------------------------------------------------------------------------------------
-- RPCs: same names and arguments as before, now checking who is calling.
drop function if exists mediship_confirm_hold(text, text, integer);  -- legacy, unauthenticated

create or replace function mediship_sweep() returns void language sql security definer set search_path = public as $$
  update mediship_requests r set status = 'unmatched'
   where status = 'open' and (
     (now() > broadcast_ends_at and not exists (select 1 from mediship_offers o where o.request_id = r.id))
     or now() > created_at + interval '10 minutes');
  update mediship_requests set status = 'expired' where status = 'held' and now() > pay_by_at;
  update mediship_requests set rx_image = null where rx_image is not null and created_at < now() - interval '24 hours';
  delete from mediship_requests where customer_ref is null and created_at < now() - interval '24 hours';
$$;

create or replace function mediship_cancel(p_id text) returns void language sql security definer set search_path = public as $$
  update mediship_requests set status = 'cancelled' where id = p_id and status = 'open' and mediship_owns(p_id);
$$;

create or replace function mediship_choose_offer(p_id text, p_offer uuid, p_fulfilment text) returns mediship_requests
language plpgsql security definer set search_path = public as $$
declare r mediship_requests; o mediship_offers; want_delivery boolean;
begin
  if not mediship_owns(p_id) then return null; end if;
  select * into o from mediship_offers where id = p_offer and request_id = p_id;
  if o.id is null then return null; end if;
  select (p_fulfilment = 'delivery' and not has_rx) into want_delivery from mediship_requests where id = p_id;  -- Rx orders are pickup only
  update mediship_requests
     set status = 'held', pharmacy = o.pharmacy, pharmacy_distance_km = o.distance_km, hold_min = o.hold_min,
         pay_by_at = now() + interval '5 minutes', pharmacy_id = o.pharmacy_id,
         fulfilment = case when want_delivery then 'delivery' else 'pickup' end,
         delivery_fee = case when want_delivery then mediship_num('delivery_fee_inr', 40) else 0 end
   where id = p_id and status = 'open' returning * into r;
  return r;
end $$;

create or replace function mediship_set_fulfilment(p_id text, p_fulfilment text) returns mediship_requests
language plpgsql security definer set search_path = public as $$
declare r mediship_requests;
begin
  if not mediship_owns(p_id) then return null; end if;
  update mediship_requests
     set fulfilment = case when p_fulfilment = 'delivery' and not has_rx then 'delivery' else 'pickup' end,
         delivery_fee = case when p_fulfilment = 'delivery' and not has_rx then mediship_num('delivery_fee_inr', 40) else 0 end
   where id = p_id and status = 'held' returning * into r;
  return r;
end $$;

create or replace function mediship_set_delivery_details(p_id text, p_name text, p_phone text, p_address text, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from mediship_requests where id = p_id and customer_ref = auth.uid()::text and status = 'held') then
    raise exception 'not your held request' using errcode = '42501';
  end if;
  insert into mediship_delivery_details (request_id, contact_name, contact_phone, address, lat, lng)
  values (p_id, left(p_name, 80), p_phone, left(p_address, 300), p_lat, p_lng)
  on conflict (request_id) do update set contact_name = excluded.contact_name, contact_phone = excluded.contact_phone,
    address = excluded.address, lat = excluded.lat, lng = excluded.lng;
end $$;

create or replace function mediship_make_offer(p_id text, p_pharmacy text, p_hold_min integer) returns mediship_requests
language plpgsql security definer set search_path = public as $$
declare r mediship_requests; d numeric; nm text; ph mediship_pharmacies;
begin
  if mediship_flag('demo_pharmacies') then
    nm := left(p_pharmacy, 60);
  else
    nm := mediship_my_pharmacy_name();          -- the name always comes from the approved account, never from the caller
    if nm is null then raise exception 'pharmacy not approved' using errcode = '42501'; end if;
  end if;
  select * into r from mediship_requests where id = p_id and status = 'open' and now() < broadcast_ends_at;
  if r.id is null then return null; end if;
  if mediship_flag('demo_pharmacies') then
    select * into ph from mediship_pharmacies where name = nm and status = 'approved' limit 1;
  else
    select * into ph from mediship_pharmacies where id = mediship_my_pharmacy_id();
  end if;
  if not mediship_flag('demo_pharmacies') then          -- only nearby pharmacies may answer
    if r.lat is null or ph.lat is null or mediship_km(r.lat, r.lng, ph.lat, ph.lng) > mediship_num('match_radius_km', 5) then return null; end if;
  end if;
  if r.lat is not null and ph.lat is not null then d := mediship_km(r.lat, r.lng, ph.lat, ph.lng);
  else d := round((0.4 + (abs(hashtext(nm)) % 21) / 10.0)::numeric, 1);   -- demo only: no location on one side
  end if;
  insert into mediship_offers (request_id, pharmacy, pharmacy_id, distance_km, hold_min) values (p_id, nm, ph.id, d, p_hold_min)
  on conflict (request_id, pharmacy) do update set hold_min = excluded.hold_min
   where mediship_offers.pharmacy_id is not distinct from excluded.pharmacy_id;
  update mediship_requests set responded_count = (select count(*) from mediship_offers where request_id = p_id)
   where id = p_id returning * into r;
  return r;
end $$;

create or replace function mediship_reject_rx(p_id text, p_pharmacy text) returns mediship_requests
language plpgsql security definer set search_path = public as $$
declare r mediship_requests; nm text;
begin
  nm := case when mediship_flag('demo_pharmacies') then left(p_pharmacy, 60) else mediship_my_pharmacy_name() end;
  if nm is null then raise exception 'pharmacy not approved' using errcode = '42501'; end if;
  -- Only a prescription order, only by a pharmacy inside the match radius (demo simulators skip the distance check).
  update mediship_requests q set status = 'rx_rejected', pharmacy = nm, pharmacy_id = mediship_my_pharmacy_id()
   where q.id = p_id and q.status = 'open' and q.has_rx and not exists (select 1 from mediship_offers where request_id = p_id)
     and (mediship_flag('demo_pharmacies') or exists (
       select 1 from mediship_pharmacies p where p.id = mediship_my_pharmacy_id() and p.lat is not null and q.lat is not null
         and mediship_km(q.lat, q.lng, p.lat, p.lng) <= mediship_num('match_radius_km', 5)))
   returning * into r;
  return r;
end $$;

create or replace function mediship_send_message(p_id text, p_sender text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if mediship_flag('demo_open_access') then who := case when p_sender = 'pharmacy' then 'pharmacy' else 'customer' end;
  elsif exists (select 1 from mediship_requests where id = p_id and customer_ref = auth.uid()::text) then who := 'customer';
  elsif mediship_pharmacy_has(p_id) then who := 'pharmacy';
  else raise exception 'not part of this order' using errcode = '42501'; end if;
  insert into mediship_messages (request_id, sender, body)
  select p_id, who, left(p_body, 500) where exists (select 1 from mediship_requests where id = p_id and status in ('held', 'paid', 'collected'));
end $$;

create or replace function mediship_review(p_id text, p_rating integer, p_remarks text) returns void language sql security definer set search_path = public as $$
  update mediship_requests set rating = least(5, greatest(1, p_rating)), remarks = left(p_remarks, 500)
   where id = p_id and status = 'collected' and mediship_owns(p_id);
$$;

create or replace function mediship_collect(p_id text) returns void language sql security definer set search_path = public as $$
  update mediship_requests set status = 'collected'
   where id = p_id and status = 'paid' and fulfilment = 'pickup'
     and (mediship_owns(p_id) or mediship_pharmacy_has(p_id));
$$;

-- Pretend payment: only on a demo project.
create or replace function mediship_pay(p_id text) returns mediship_requests
language plpgsql security definer set search_path = public as $$
declare r mediship_requests;
begin
  if not mediship_flag('demo_payments') then raise exception 'payments are confirmed by the payment gateway' using errcode = '42501'; end if;
  perform mediship_sweep();
  update mediship_requests set status = 'paid', pickup_until = now() + make_interval(mins => coalesce(hold_min, 30)),
         delivery_partner = case when fulfilment = 'delivery' then 'Demo courier' else null end
   where id = p_id and status = 'held' and mediship_owns(p_id) returning * into r;
  if r.id is null then select * into r from mediship_requests where id = p_id; end if;
  return r;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Payments (written only by the edge functions with the service role)
create table if not exists mediship_payments (
  id uuid primary key default gen_random_uuid(),
  request_id text not null references mediship_requests(id) on delete cascade,
  provider text not null, provider_ref text not null,            -- e.g. razorpay + payment link id
  provider_payment_id text,
  amount_paise integer not null check (amount_paise > 0),
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refund_due')),
  event_ids text[] not null default '{}',                         -- webhook ids already applied (idempotency)
  created_at timestamptz not null default now(), paid_at timestamptz,
  unique (provider, provider_ref)
);
alter table mediship_payments enable row level security;
create policy pay_read_owner on mediship_payments for select to authenticated
  using (exists (select 1 from mediship_requests r where r.id = request_id and r.customer_ref = auth.uid()::text));

-- What should this customer pay right now? Amount is always computed here, never taken from the client.
-- Sortit's money is the flat fee (+ the delivery partner's fee, passed through). Medicine price is never part of it.
create or replace function mediship_payment_quote(p_request_id text, p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r mediship_requests; amt int;
begin
  select * into r from mediship_requests where id = p_request_id and customer_ref = p_user::text;
  if r.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if r.status <> 'held' or r.pay_by_at is null or now() > r.pay_by_at then return jsonb_build_object('ok', false, 'reason', 'not_payable'); end if;
  if r.fulfilment = 'delivery' and not exists (select 1 from mediship_delivery_details where request_id = r.id) then
    return jsonb_build_object('ok', false, 'reason', 'delivery_details_missing');
  end if;
  amt := (mediship_num('platform_fee_inr', 15) + r.delivery_fee) * 100;
  return jsonb_build_object('ok', true, 'amount_paise', amt, 'pay_by_at', r.pay_by_at, 'pharmacy', r.pharmacy);
end $$;

create or replace function mediship_payment_record(p_request_id text, p_provider text, p_ref text, p_amount int) returns void
language sql security definer set search_path = public as $$
  insert into mediship_payments (request_id, provider, provider_ref, amount_paise) values (p_request_id, p_provider, p_ref, p_amount)
  on conflict (provider, provider_ref) do nothing;
$$;

-- Called by the payment webhook after the signature is checked. Idempotent.
create or replace function mediship_pay_verified(p_provider text, p_ref text, p_payment_id text, p_amount_paise int, p_event_id text) returns text
language plpgsql security definer set search_path = public as $$
declare pay mediship_payments; r mediship_requests;
begin
  select * into pay from mediship_payments where provider = p_provider and provider_ref = p_ref for update;
  if pay.id is null then return 'unknown'; end if;
  if p_event_id is not null and p_event_id = any (pay.event_ids) then return 'duplicate'; end if;
  update mediship_payments set event_ids = array_append(event_ids, p_event_id) where id = pay.id and p_event_id is not null;
  if pay.status = 'paid' then return 'duplicate'; end if;
  if p_amount_paise <> pay.amount_paise then
    update mediship_payments set status = 'failed' where id = pay.id;
    return 'amount_mismatch';
  end if;
  select * into r from mediship_requests where id = pay.request_id for update;
  if r.status = 'held' and now() <= r.pay_by_at then
    update mediship_requests set status = 'paid', pickup_until = now() + make_interval(mins => coalesce(hold_min, 30)) where id = r.id;
    update mediship_payments set status = 'paid', provider_payment_id = p_payment_id, paid_at = now() where id = pay.id;
    return 'paid';
  end if;
  -- Money arrived but the hold had already ended (or the order was cancelled): keep the order as it is, flag for refund.
  update mediship_payments set status = 'refund_due', provider_payment_id = p_payment_id, paid_at = now() where id = pay.id;
  update mediship_requests set needs_refund = true where id = r.id;
  return 'late';
end $$;

-- ---------------------------------------------------------------------------------------------
-- Delivery partner orders
create table if not exists mediship_deliveries (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique references mediship_requests(id) on delete cascade,
  provider text not null, provider_order_id text,
  status text not null default 'pending' check (status in ('pending', 'created', 'courier_assigned', 'picked_up', 'delivered', 'cancelled', 'failed')),
  tracking_url text, courier_name text, courier_phone text,
  cod_paise integer not null default 0,                    -- medicine bill the courier collects for the pharmacy (0 = prepaid / none)
  error text, last_event jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index if not exists mediship_deliveries_provider_order_uq on mediship_deliveries (provider, provider_order_id) where provider_order_id is not null;
alter table mediship_deliveries enable row level security;
create policy del_read on mediship_deliveries for select to authenticated using (
  mediship_pharmacy_has(request_id)
  or exists (select 1 from mediship_requests r where r.id = request_id and r.customer_ref = auth.uid()::text));

-- Everything the delivery function needs to place an order, after checking the caller is the pharmacy holding this paid order.
create or replace function mediship_delivery_context(p_request_id text, p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r mediship_requests; ph mediship_pharmacies; dd mediship_delivery_details;
begin
  select * into ph from mediship_pharmacies where user_id = p_user and status = 'approved' and licence_valid_until >= current_date;
  if ph.id is null then return jsonb_build_object('ok', false, 'reason', 'pharmacy_not_approved'); end if;
  select * into r from mediship_requests where id = p_request_id and pharmacy_id = ph.id;
  if r.id is null then return jsonb_build_object('ok', false, 'reason', 'not_your_order'); end if;
  if r.status <> 'paid' or r.fulfilment <> 'delivery' then return jsonb_build_object('ok', false, 'reason', 'not_ready_for_delivery'); end if;
  if r.has_rx then return jsonb_build_object('ok', false, 'reason', 'rx_pickup_only'); end if;
  if exists (select 1 from mediship_deliveries where request_id = r.id and status <> 'failed' and status <> 'cancelled') then
    return jsonb_build_object('ok', false, 'reason', 'already_created');
  end if;
  select * into dd from mediship_delivery_details where request_id = r.id;
  if dd.request_id is null then return jsonb_build_object('ok', false, 'reason', 'delivery_details_missing'); end if;
  return jsonb_build_object('ok', true, 'request_id', r.id,
    'pickup', jsonb_build_object('name', ph.name, 'phone', ph.phone, 'address', ph.address || ', ' || ph.city || ' ' || ph.pincode, 'lat', ph.lat, 'lng', ph.lng),
    'drop', jsonb_build_object('name', dd.contact_name, 'phone', dd.contact_phone, 'address', dd.address, 'lat', dd.lat, 'lng', dd.lng));
end $$;

create or replace function mediship_delivery_save(p_request_id text, p_provider text, p_order_id text, p_status text, p_cod_paise int, p_tracking text, p_error text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into mediship_deliveries (request_id, provider, provider_order_id, status, cod_paise, tracking_url, error)
  values (p_request_id, p_provider, p_order_id, p_status, coalesce(p_cod_paise, 0), p_tracking, p_error)
  on conflict (request_id) do update set provider = excluded.provider, provider_order_id = excluded.provider_order_id, status = excluded.status,
    cod_paise = excluded.cod_paise, tracking_url = excluded.tracking_url, error = excluded.error, updated_at = now();
  if p_status in ('created', 'courier_assigned', 'picked_up') then
    update mediship_requests set delivery_partner = p_provider where id = p_request_id;
  end if;
end $$;

-- Called by the delivery webhook after its signature is checked.
create or replace function mediship_delivery_update(p_provider text, p_order_id text, p_status text, p_courier_name text, p_courier_phone text, p_tracking text, p_event jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare d mediship_deliveries;
begin
  select * into d from mediship_deliveries where provider = p_provider and provider_order_id = p_order_id for update;
  if d.id is null then return 'unknown'; end if;
  -- never go backwards (partners resend old events)
  if array_position(array['pending', 'created', 'courier_assigned', 'picked_up', 'delivered'], p_status) is not null
     and array_position(array['pending', 'created', 'courier_assigned', 'picked_up', 'delivered'], d.status) is not null
     and array_position(array['pending', 'created', 'courier_assigned', 'picked_up', 'delivered'], p_status) < array_position(array['pending', 'created', 'courier_assigned', 'picked_up', 'delivered'], d.status) then
    return 'stale';
  end if;
  if d.status in ('delivered', 'cancelled') then return 'stale'; end if;
  update mediship_deliveries set status = p_status, courier_name = coalesce(p_courier_name, courier_name), courier_phone = coalesce(p_courier_phone, courier_phone),
         tracking_url = coalesce(p_tracking, tracking_url), last_event = p_event, updated_at = now() where id = d.id;
  if p_courier_name is not null then update mediship_requests set delivery_partner = left(p_courier_name, 60) where id = d.request_id; end if;
  if p_status = 'delivered' then update mediship_requests set status = 'collected' where id = d.request_id and status = 'paid'; end if;
  return 'ok';
end $$;

-- ---------------------------------------------------------------------------------------------
-- Who may call what. Functions run as their owner, so anything not meant for the public is revoked here.
revoke all on function mediship_payment_quote(text, uuid), mediship_payment_record(text, text, text, int), mediship_pay_verified(text, text, text, int, text),
  mediship_delivery_context(text, uuid), mediship_delivery_save(text, text, text, text, int, text, text), mediship_delivery_update(text, text, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function mediship_payment_quote(text, uuid), mediship_payment_record(text, text, text, int), mediship_pay_verified(text, text, text, int, text),
  mediship_delivery_context(text, uuid), mediship_delivery_save(text, text, text, text, int, text, text), mediship_delivery_update(text, text, text, text, text, text, jsonb)
  to service_role;
revoke all on function mediship_flag(text), mediship_num(text, int) from public, anon, authenticated;
grant execute on function mediship_flag(text), mediship_num(text, int) to anon, authenticated, service_role;  -- policies call these as the caller

-- ---------------------------------------------------------------------------------------------
-- Real sign-in refuses to start unless this says ready (the app calls it; see src/auth.tsx).
-- It looks at the live database, not at a setting someone could forget: RLS on, no open read policy, demo switches off.
create or replace function mediship_security_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare problems text[] := '{}'; t text;
begin
  foreach t in array array['mediship_requests', 'mediship_offers', 'mediship_messages', 'mediship_profiles', 'mediship_pharmacies', 'mediship_payments', 'mediship_deliveries', 'mediship_delivery_details', 'mediship_config', 'mediship_admins'] loop
    if not coalesce((select relrowsecurity from pg_class where oid = ('public.' || t)::regclass), false) then problems := array_append(problems, 'row-level security is off on ' || t); end if;
  end loop;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename like 'mediship\_%' and cmd in ('SELECT', 'ALL') and qual = 'true') then
    problems := array_append(problems, 'a table still has a read-everything policy'::text);
  end if;
  if mediship_flag('demo_open_access') then problems := array_append(problems, 'demo_open_access is on'::text); end if;
  if mediship_flag('demo_payments') then problems := array_append(problems, 'demo_payments is on'::text); end if;
  if mediship_flag('demo_pharmacies') then problems := array_append(problems, 'demo_pharmacies is on'::text); end if;
  if not exists (select 1 from storage.buckets where id = 'rx-images' and not public) then problems := array_append(problems, 'rx-images bucket missing or public'::text); end if;
  if not exists (select 1 from storage.buckets where id = 'pharmacy-licences' and not public) then problems := array_append(problems, 'pharmacy-licences bucket missing or public'::text); end if;
  return jsonb_build_object('ready', cardinality(problems) = 0, 'problems', to_jsonb(problems));
end $$;
grant execute on function mediship_security_status() to anon, authenticated, service_role;
grant execute on function mediship_pharmacy_open(), mediship_pharmacy_held(text), mediship_pharmacy_request(text) to anon, authenticated;
