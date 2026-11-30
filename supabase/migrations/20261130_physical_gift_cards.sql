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
