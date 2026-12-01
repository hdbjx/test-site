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
