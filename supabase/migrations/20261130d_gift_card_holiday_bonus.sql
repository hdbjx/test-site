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

begin;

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
