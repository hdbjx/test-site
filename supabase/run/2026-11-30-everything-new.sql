-- Every Detail: everything new from Nov 30, 2026, in one run.
-- Paste the whole file into Supabase → SQL Editor → Run. All or nothing: if any part fails,
-- nothing is changed. Safe to run again.
--
--   1. Physical gift cards: sticker codes, batches, activation, void       (20261130)
--   2. Any active team member can sell a physical card                     (20261130b)
--   3. Detail+ price cut: maintenance ~5% lower, bigger discounts, $90 min  (20261130c)
--   4. Holiday gift card bonus: $20 in rewards per $100 given, to Dec 31   (20261130d)

begin;

-- Stop early with a clear message if something this builds on isn't there yet.
do $$
declare
  missing text[] := array[]::text[];
  t text;
begin
  foreach t in array array['public.gift_cards','public.gift_card_orders','public.gift_card_transactions',
                           'public.reward_wallets','public.reward_transactions','public.clients','public.jobs',
                           'public.profiles','public.company_settings',
                           'public.detail_plus_tasks','public.detail_plus_rhythms','public.detail_plus_settings'] loop
    if to_regclass(t) is null then missing := missing || t; end if;
  end loop;
  if to_regprocedure('public.is_manager()') is null then missing := missing || 'public.is_manager()'::text; end if;
  if array_length(missing, 1) > 0 then
    raise exception 'Not run: missing %', array_to_string(missing, ', ')
      using hint = 'Gift cards + rewards (gift-cards-and-rewards-v1.1.sql), company settings and Detail+ v2 need to be set up first.';
  end if;
end $$;

-- =====================================================================
-- 1. 20261130_physical_gift_cards.sql
-- =====================================================================

-- Every Detail physical gift cards
-- Printed cards carry a code sticker. Codes are created in batches as `inactive`
-- with a $0 balance, so an unsold sticker is worthless. A manager activates the
-- card at the moment of sale, which sets the value and logs the sale.
-- Every existing redeem / validate / claim path already requires status = 'active'.
-- Idempotent: safe to run more than once.

alter table public.gift_cards add column if not exists source text not null default 'online';
alter table public.gift_cards add column if not exists print_batch text;
alter table public.gift_cards add column if not exists activated_at timestamptz;
alter table public.gift_cards add column if not exists activated_by uuid references public.profiles(id) on delete set null;
alter table public.gift_cards add column if not exists sale_payment_method text;
alter table public.gift_cards add column if not exists purchaser_name text;
alter table public.gift_cards add column if not exists purchaser_phone text;
alter table public.gift_cards add column if not exists sale_note text;

-- Replace the status / value checks so inactive $0 cards are allowed.
do $$
declare r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where n.nspname = 'public' and rel.relname = 'gift_cards' and con.contype = 'c'
      and (pg_get_constraintdef(con.oid) ilike '%status%' or pg_get_constraintdef(con.oid) ilike '%initial_value_cents%' or pg_get_constraintdef(con.oid) ilike '%source%' or pg_get_constraintdef(con.oid) ilike '%sale_payment_method%')
  loop
    execute format('alter table public.gift_cards drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.gift_cards add constraint gift_cards_status_check
  check (status in ('inactive','active','depleted','void'));
alter table public.gift_cards add constraint gift_cards_source_check
  check (source in ('online','physical'));
alter table public.gift_cards add constraint gift_cards_initial_value_check
  check (initial_value_cents >= 0 and (status = 'inactive' or status = 'void' or initial_value_cents > 0));
alter table public.gift_cards add constraint gift_cards_sale_payment_method_check
  check (sale_payment_method is null or sale_payment_method in ('cash','check','venmo','zelle','card','comp'));

create index if not exists gift_cards_source_status_idx on public.gift_cards(source, status);
create index if not exists gift_cards_print_batch_idx on public.gift_cards(print_batch);

-- Create a batch of inactive physical codes for a sticker sheet.
create or replace function public.create_physical_gift_card_batch(p_count integer, p_label text default null)
returns table(card_id uuid, card_code text, batch text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch text := coalesce(nullif(trim(p_label), ''), 'Batch ' || to_char(now() at time zone 'America/New_York', 'YYYY-MM-DD HH24:MI'));
  v_code text;
  i integer;
  c public.gift_cards%rowtype;
begin
  if not public.is_manager() then raise exception 'manager_required'; end if;
  if p_count is null or p_count < 1 or p_count > 500 then raise exception 'count_must_be_1_to_500'; end if;

  for i in 1..p_count loop
    loop
      v_code := 'ED-' || upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 4)) || '-' ||
                upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 4)) || '-' ||
                upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 4));
      exit when not exists (select 1 from public.gift_cards where code = v_code);
    end loop;

    insert into public.gift_cards(code, initial_value_cents, balance_cents, status, source, print_batch, issued_at)
    values (v_code, 0, 0, 'inactive', 'physical', v_batch, now())
    returning * into c;

    card_id := c.id; card_code := c.code; batch := v_batch;
    return next;
  end loop;
end;
$$;

revoke execute on function public.create_physical_gift_card_batch(integer, text) from public, anon;
grant execute on function public.create_physical_gift_card_batch(integer, text) to authenticated;

-- Activate a physical card at the moment of sale.
create or replace function public.activate_physical_gift_card(
  p_code text,
  p_amount_cents integer,
  p_payment_method text,
  p_purchaser_name text default null,
  p_purchaser_phone text default null,
  p_recipient_name text default null,
  p_note text default null
)
returns table(card_id uuid, card_code text, balance_cents integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.gift_cards%rowtype;
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  if not public.is_manager() then raise exception 'manager_required'; end if;
  if p_amount_cents is null or p_amount_cents < 500 or p_amount_cents > 200000 then raise exception 'amount_must_be_5_to_2000'; end if;
  if p_payment_method is null or p_payment_method not in ('cash','check','venmo','zelle','card','comp') then raise exception 'invalid_payment_method'; end if;

  select * into c from public.gift_cards where code = v_code for update;
  if not found then raise exception 'gift_card_not_found'; end if;
  if c.source <> 'physical' then raise exception 'not_a_physical_card'; end if;
  if c.status <> 'inactive' then raise exception 'gift_card_already_%', c.status; end if;

  update public.gift_cards
  set initial_value_cents = p_amount_cents,
      balance_cents = p_amount_cents,
      status = 'active',
      issued_at = now(),
      activated_at = now(),
      activated_by = auth.uid(),
      sale_payment_method = p_payment_method,
      purchaser_name = nullif(trim(p_purchaser_name), ''),
      purchaser_phone = nullif(trim(p_purchaser_phone), ''),
      recipient_name = nullif(trim(p_recipient_name), ''),
      sale_note = nullif(trim(p_note), ''),
      updated_at = now()
  where id = c.id
  returning * into c;

  insert into public.gift_card_transactions(gift_card_id, amount_cents, transaction_type, note, actor_user_id)
  values (c.id, p_amount_cents, 'issue', 'Physical card activated · ' || p_payment_method, auth.uid());

  return query select c.id, c.code, c.balance_cents;
end;
$$;

revoke execute on function public.activate_physical_gift_card(text, integer, text, text, text, text, text) from public, anon;
grant execute on function public.activate_physical_gift_card(text, integer, text, text, text, text, text) to authenticated;

-- Void an unsold sticker (lost, damaged, misprinted). Sold cards are voided by hand.
create or replace function public.void_physical_gift_card(p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare c public.gift_cards%rowtype;
begin
  if not public.is_manager() then raise exception 'manager_required'; end if;
  select * into c from public.gift_cards where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then raise exception 'gift_card_not_found'; end if;
  if c.source <> 'physical' or c.status <> 'inactive' then raise exception 'only_unsold_physical_cards_can_be_voided_here'; end if;
  update public.gift_cards set status = 'void', updated_at = now() where id = c.id;
end;
$$;

revoke execute on function public.void_physical_gift_card(text) from public, anon;
grant execute on function public.void_physical_gift_card(text) to authenticated;

-- =====================================================================
-- 2. 20261130b_staff_gift_card_sales.sql
-- =====================================================================

-- Every Detail: any active team member can sell a physical gift card (Team App build 128).
-- Run after 20261130_physical_gift_cards.sql. Idempotent.
--
-- Activation is open to every active staff profile, not just managers, so the crew can sell a
-- card right after a job. Every sale records who sold it (activated_by), the job it was sold on,
-- and how it was paid, and it pings the managers so cash can be collected.

alter table public.gift_cards add column if not exists sold_on_job_id uuid references public.jobs(id) on delete set null;

create or replace function public.is_active_staff()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.active);
$$;
revoke execute on function public.is_active_staff() from public, anon;
grant execute on function public.is_active_staff() to authenticated;

drop function if exists public.activate_physical_gift_card(text, integer, text, text, text, text, text);

create or replace function public.activate_physical_gift_card(
  p_code text,
  p_amount_cents integer,
  p_payment_method text,
  p_purchaser_name text default null,
  p_purchaser_phone text default null,
  p_recipient_name text default null,
  p_note text default null,
  p_job_id uuid default null
)
returns table(card_id uuid, card_code text, balance_cents integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.gift_cards%rowtype;
  v_code text := upper(trim(coalesce(p_code, '')));
  v_seller text;
  v_method text;
begin
  if not public.is_active_staff() then raise exception 'staff_required'; end if;
  if p_amount_cents is null or p_amount_cents < 500 or p_amount_cents > 200000 then raise exception 'amount_must_be_5_to_2000'; end if;
  if p_payment_method is null or p_payment_method not in ('cash','check','venmo','zelle','card','comp') then raise exception 'invalid_payment_method'; end if;
  -- Comped cards give away value, so only managers can do it.
  if p_payment_method = 'comp' and not public.is_manager() then raise exception 'comp_requires_manager'; end if;

  select * into c from public.gift_cards where code = v_code for update;
  if not found then raise exception 'gift_card_not_found'; end if;
  if c.source <> 'physical' then raise exception 'not_a_physical_card'; end if;
  if c.status <> 'inactive' then raise exception 'gift_card_already_%', c.status; end if;

  update public.gift_cards
  set initial_value_cents = p_amount_cents,
      balance_cents = p_amount_cents,
      status = 'active',
      issued_at = now(),
      activated_at = now(),
      activated_by = auth.uid(),
      sale_payment_method = p_payment_method,
      purchaser_name = nullif(trim(p_purchaser_name), ''),
      purchaser_phone = nullif(trim(p_purchaser_phone), ''),
      recipient_name = nullif(trim(p_recipient_name), ''),
      sale_note = nullif(trim(p_note), ''),
      sold_on_job_id = p_job_id,
      updated_at = now()
  where id = c.id
  returning * into c;

  insert into public.gift_card_transactions(gift_card_id, amount_cents, transaction_type, job_id, note, actor_user_id)
  values (c.id, p_amount_cents, 'issue', p_job_id, 'Physical card sold · ' || p_payment_method, auth.uid());

  -- Tell the managers. A notification problem must never undo a sale.
  begin
    select coalesce(nullif(trim(p.full_name), ''), 'A team member') into v_seller from public.profiles p where p.id = auth.uid();
    v_method := case p_payment_method when 'venmo' then 'Venmo' when 'zelle' then 'Zelle' else initcap(p_payment_method) end;
    perform public.emit_ops_event(
      p_event_type      => 'gift_card_sold',
      p_category        => 'gift_cards',
      p_title           => coalesce(v_seller, 'A team member') || ' sold a $' || case when p_amount_cents % 100 = 0 then (p_amount_cents / 100)::text else trim(to_char(p_amount_cents / 100.0, 'FM999999990.00')) end || ' gift card',
      p_body            => v_method || case when p_payment_method = 'cash' then ' · collect the cash' else '' end
                           || case when nullif(trim(p_purchaser_name), '') is not null then ' · ' || trim(p_purchaser_name) else '' end
                           || ' · ' || c.code,
      p_severity        => 'info',
      p_source          => 'team_app',
      p_target_staff_id => null,
      p_entity_type     => 'gift_card',
      p_entity_id       => c.id::text,
      p_action_required => p_payment_method = 'cash',
      p_action_route    => '/gift-cards',
      p_metadata        => jsonb_build_object('code', c.code, 'amountCents', p_amount_cents, 'paymentMethod', p_payment_method, 'jobId', p_job_id)
    );
  exception when others then
    null;
  end;

  return query select c.id, c.code, c.balance_cents;
end;
$$;

revoke execute on function public.activate_physical_gift_card(text, integer, text, text, text, text, text, uuid) from public, anon;
grant execute on function public.activate_physical_gift_card(text, integer, text, text, text, text, text, uuid) to authenticated;

-- =====================================================================
-- 3. 20261130c_detail_plus_cheaper.sql
-- =====================================================================

-- Detail+ price cut (2026-11-30), matches src/data/detailplus.ts:
--   * Maintenance tasks (wash, wheels, windows, vacuum, dash, mats) about 5% lower
--   * every rhythm discount up 3 points
--   * per-visit minimum $100 -> $90
--
-- Each update only touches a row that still has the original seed value, so a price a
-- manager already changed in the Team App is left alone (and listed in the notices).
-- Safe to run more than once. Existing memberships keep the price they joined at.

do $$
declare
  n int;
begin
  -- Tasks: (id, old prices, new prices) per vehicle: sedan, small SUV, small truck, large SUV, minivan, large truck.
  update public.detail_plus_tasks t set
    price_sedan = v.n1, price_small_suv = v.n2, price_small_truck = v.n3,
    price_large_suv = v.n4, price_minivan = v.n5, price_large_truck = v.n6,
    updated_at = now()
  from (values
    ('wash',    45,51,54,57,60,63, 43,48,51,54,57,60),
    ('wheels',  25,28,30,32,33,35, 24,27,29,30,31,33),
    ('windows', 20,23,24,25,27,28, 19,22,23,24,26,27),
    ('vacuum',  30,34,36,38,40,42, 29,32,34,36,38,40),
    ('dash',    20,23,24,25,27,28, 19,22,23,24,26,27),
    ('mats',    10,11,12,13,13,14, 10,10,11,12,12,13)
  ) as v(id, o1,o2,o3,o4,o5,o6, n1,n2,n3,n4,n5,n6)
  where t.id = v.id
    and t.price_sedan = v.o1 and t.price_small_suv = v.o2 and t.price_small_truck = v.o3
    and t.price_large_suv = v.o4 and t.price_minivan = v.o5 and t.price_large_truck = v.o6;
  get diagnostics n = row_count;
  raise notice 'Detail+ tasks repriced: % of 6 (others were already changed by hand or already updated)', n;

  update public.detail_plus_rhythms r set discount = v.new_discount, updated_at = now()
  from (values
    ('weekly',    0.20, 0.23),
    ('biweekly',  0.15, 0.18),
    ('3weeks',    0.12, 0.15),
    ('monthly',   0.10, 0.13),
    ('6weeks',    0.07, 0.10),
    ('2months',   0.05, 0.08),
    ('quarterly', 0.03, 0.06)
  ) as v(id, old_discount, new_discount)
  where r.id = v.id and r.discount = v.old_discount;
  get diagnostics n = row_count;
  raise notice 'Detail+ rhythm discounts raised: % of 7', n;

  update public.detail_plus_settings set minimum_per_visit = 90, updated_at = now()
  where id and minimum_per_visit = 100;
  get diagnostics n = row_count;
  raise notice 'Detail+ minimum set to $90: %', case when n = 1 then 'yes' else 'skipped (was not $100)' end;
end $$;

-- =====================================================================
-- 4. 20261130d_gift_card_holiday_bonus.sql
-- =====================================================================

-- Every Detail: holiday gift-card bonus.
-- For every $100 of gift cards someone buys for another person, the buyer gets $20 in rewards.
-- Run after 20261130_physical_gift_cards.sql and 20261130b_staff_gift_card_sales.sql. Safe to re-run.
--
-- The deal lives in company_settings under 'gift_card_promo' (edit it there to change the dates,
-- the amounts, or to turn it off). Dollars, dates are Eastern and inclusive:
--   {"enabled": true, "name": "Holiday bonus", "every": 100, "reward": 20,
--    "startsOn": "2026-11-30", "endsOn": "2026-12-31"}
--
-- How it pays out:
--   * Online: the bonus is worked out when the order is placed (so paying a day after the deal
--     ends still counts) and stored on the order. It lands in the buyer's rewards when a manager
--     approves the payment.
--   * In person: when a team member activates a physical card, using the deal as it is that day.
--     Comped cards never earn it.
--   * "For someone else" = the recipient's name is not the buyer's name (and, online, the
--     recipient email is not the buyer's email). A physical card with no recipient name counts,
--     since in-person cards are bought as gifts.
--   * The buyer is matched to their client record (the job the card was sold on, then email, then
--     phone), or a new client is made. Signing up later with the same email links the account,
--     so the rewards show up there.
--   * Each card pays out at most once (gift_card_promo_awards.gift_card_id is unique).
--   * A problem here never blocks activating a card; it only skips the bonus.


insert into public.company_settings (key, value) values
  ('gift_card_promo', '{"enabled": true, "name": "Holiday bonus", "every": 100, "reward": 20, "startsOn": "2026-11-30", "endsOn": "2026-12-31"}')
on conflict (key) do nothing;

alter table public.gift_card_orders add column if not exists promo_reward_cents integer not null default 0;

create table if not exists public.gift_card_promo_awards (
  id uuid primary key default gen_random_uuid(),
  gift_card_id uuid not null unique references public.gift_cards(id) on delete cascade,
  order_id uuid references public.gift_card_orders(id) on delete set null,
  client_id uuid not null references public.clients(id) on delete cascade,
  reward_cents integer not null check (reward_cents > 0),
  reward_transaction_id uuid references public.reward_transactions(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists gift_card_promo_awards_client_idx on public.gift_card_promo_awards(client_id);

alter table public.gift_card_promo_awards enable row level security;
revoke all on public.gift_card_promo_awards from public, anon;
grant select on public.gift_card_promo_awards to authenticated;
drop policy if exists "Staff read gift card promo awards" on public.gift_card_promo_awards;
create policy "Staff read gift card promo awards" on public.gift_card_promo_awards
  for select to authenticated using (public.is_active_staff());

-- The bonus for a card of p_amount_cents bought today, or 0 when the deal is off.
create or replace function public.ed_gift_promo_reward_cents(p_amount_cents integer)
returns integer
language plpgsql stable security definer set search_path = public as $$
declare
  v jsonb;
  v_today date := (now() at time zone 'America/New_York')::date;
  v_every integer;
  v_reward integer;
begin
  select value into v from public.company_settings where key = 'gift_card_promo';
  if v is null or coalesce((v->>'enabled')::boolean, false) is not true then return 0; end if;
  if nullif(v->>'startsOn', '') is not null and v_today < (v->>'startsOn')::date then return 0; end if;
  if nullif(v->>'endsOn', '') is not null and v_today > (v->>'endsOn')::date then return 0; end if;
  v_every := round(coalesce((v->>'every')::numeric, 0) * 100);
  v_reward := round(coalesce((v->>'reward')::numeric, 0) * 100);
  if v_every <= 0 or v_reward <= 0 or coalesce(p_amount_cents, 0) <= 0 then return 0; end if;
  return (p_amount_cents / v_every) * v_reward;
exception when others then
  return 0;
end $$;
revoke execute on function public.ed_gift_promo_reward_cents(integer) from public, anon;

create or replace function public.ed_gift_is_for_someone_else(
  p_purchaser_name text, p_recipient_name text,
  p_purchaser_email text default null, p_recipient_email text default null
) returns boolean
language sql immutable as $$
  select lower(regexp_replace(trim(coalesce(p_recipient_name, '')), '\s+', ' ', 'g'))
           <> lower(regexp_replace(trim(coalesce(p_purchaser_name, '')), '\s+', ' ', 'g'))
     and (nullif(lower(trim(p_recipient_email)), '') is null
          or nullif(lower(trim(p_purchaser_email)), '') is null
          or lower(trim(p_recipient_email)) <> lower(trim(p_purchaser_email)))
$$;

-- Online orders: lock in the bonus when the order is placed. Worked out here, never sent by the site.
create or replace function public.gift_card_orders_set_promo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.promo_reward_cents := case
    when public.ed_gift_is_for_someone_else(new.purchaser_name, new.recipient_name, new.purchaser_email, new.recipient_email)
      then public.ed_gift_promo_reward_cents(new.amount_cents)
    else 0
  end;
  return new;
end $$;
drop trigger if exists gift_card_orders_set_promo on public.gift_card_orders;
create trigger gift_card_orders_set_promo before insert on public.gift_card_orders
for each row execute function public.gift_card_orders_set_promo();

-- Find (or make) the buyer's client record.
create or replace function public.ed_gift_promo_client(
  p_name text, p_email text, p_phone text, p_job_id uuid default null
) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  v_client uuid;
  v_name text := nullif(trim(p_name), '');
  v_email text := nullif(lower(trim(p_email)), '');
  v_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_first text;
begin
  if p_job_id is not null then
    select j.client_id into v_client from public.jobs j where j.id = p_job_id;
  end if;

  -- Same rule account sign-up uses to link a client, so the rewards follow the email.
  if v_client is null and v_email is not null then
    select c.id into v_client from public.clients c
    where lower(trim(c.email)) = v_email order by c.created_at asc limit 1;
  end if;

  if v_client is null and length(v_digits) >= 10 then
    select c.id into v_client from public.clients c
    where right(regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g'), 10) = right(v_digits, 10)
    order by c.created_at asc limit 1;
  end if;

  if v_client is not null then
    if v_email is not null then
      update public.clients set email = v_email, updated_at = now()
      where id = v_client and nullif(trim(email), '') is null;
    end if;
    return v_client;
  end if;

  if v_name is null or (v_email is null and length(v_digits) < 10) then return null; end if;
  v_first := split_part(v_name, ' ', 1);
  insert into public.clients (full_name, first_name, last_name, phone, email, source)
  values (v_name, v_first, nullif(trim(substr(v_name, length(v_first) + 1)), ''),
          nullif(trim(p_phone), ''), v_email, 'gift_card')
  returning id into v_client;
  return v_client;
end $$;
revoke execute on function public.ed_gift_promo_client(text, text, text, uuid) from public, anon;

-- Pay the bonus for one card. Returns the cents awarded (0 if nothing was due or it was already paid).
create or replace function public.ed_award_gift_card_promo(p_card_id uuid)
returns integer
language plpgsql volatile security definer set search_path = public as $$
declare
  c public.gift_cards%rowtype;
  o public.gift_card_orders%rowtype;
  v_cents integer := 0;
  v_client uuid;
  v_tx uuid;
  v_note text;
begin
  select * into c from public.gift_cards where id = p_card_id;
  if not found or c.status <> 'active' then return 0; end if;
  if exists (select 1 from public.gift_card_promo_awards a where a.gift_card_id = c.id) then return 0; end if;

  if c.order_id is not null then
    select * into o from public.gift_card_orders where id = c.order_id;
    if not found then return 0; end if;
    v_cents := coalesce(o.promo_reward_cents, 0);
    if v_cents <= 0 then return 0; end if;
    v_client := public.ed_gift_promo_client(o.purchaser_name, o.purchaser_email, o.purchaser_phone, null);
    v_note := 'Holiday gift card bonus · ' || o.reference || ' · for ' || o.recipient_name;
  elsif c.source = 'physical' then
    if coalesce(c.sale_payment_method, '') = 'comp' then return 0; end if;
    if c.purchaser_name is null and c.purchaser_phone is null and c.sold_on_job_id is null then return 0; end if;
    if c.recipient_name is not null and not public.ed_gift_is_for_someone_else(c.purchaser_name, c.recipient_name) then return 0; end if;
    v_cents := public.ed_gift_promo_reward_cents(c.initial_value_cents);
    if v_cents <= 0 then return 0; end if;
    v_client := public.ed_gift_promo_client(c.purchaser_name, null, c.purchaser_phone, c.sold_on_job_id);
    v_note := 'Holiday gift card bonus · card ' || right(c.code, 4) || coalesce(' · for ' || c.recipient_name, '');
  else
    return 0;
  end if;

  if v_client is null then return 0; end if;

  insert into public.reward_wallets (client_id, balance_cents, lifetime_earned_cents)
  values (v_client, v_cents, v_cents)
  on conflict (client_id) do update
    set balance_cents = reward_wallets.balance_cents + excluded.balance_cents,
        lifetime_earned_cents = reward_wallets.lifetime_earned_cents + excluded.lifetime_earned_cents,
        updated_at = now();

  insert into public.reward_transactions (client_id, amount_cents, transaction_type, note, actor_user_id)
  values (v_client, v_cents, 'earn', v_note, auth.uid())
  returning id into v_tx;

  insert into public.gift_card_promo_awards (gift_card_id, order_id, client_id, reward_cents, reward_transaction_id)
  values (c.id, c.order_id, v_client, v_cents, v_tx);

  return v_cents;
end $$;
revoke execute on function public.ed_award_gift_card_promo(uuid) from public, anon;

-- Fire on activation: online cards are inserted active by approve_gift_card_order();
-- physical cards flip from inactive to active in activate_physical_gift_card().
create or replace function public.gift_cards_award_promo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status = 'inactive') then
    begin
      perform public.ed_award_gift_card_promo(new.id);
    exception when others then
      raise warning 'gift card promo skipped for %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end $$;
drop trigger if exists gift_cards_award_promo on public.gift_cards;
create trigger gift_cards_award_promo after insert or update of status on public.gift_cards
for each row execute function public.gift_cards_award_promo();

notify pgrst, 'reload schema';
commit;
