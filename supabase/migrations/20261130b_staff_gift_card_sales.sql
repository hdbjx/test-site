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
