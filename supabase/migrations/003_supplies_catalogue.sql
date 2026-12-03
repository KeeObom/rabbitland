-- Real cages, accessories, manure and urine with current prices.
-- Run once in Supabase: SQL Editor → New query → paste → Run. Safe to re-run
-- (it updates the price/name/description of these products each time).
-- Descriptions are short starters — edit them in Admin → Products.

insert into products (slug, name, category, price, unit, description, specs, stock, sort_order, active) values
-- CAGES
('single-cage',      'Single Cage',        'cages', 40000,  'per cage',
 'A single-compartment cage for one rabbit: ideal for a buck, a breeding doe or a first rabbit.', '{"1 room"}', null, 10, true),
('double-cage',      'Double Cage',        'cages', 80000,  'per cage',
 'Two separate compartments in one unit, for two rabbits side by side.', '{"2 rooms"}', null, 20, true),
('cage-8-rooms',     '8-Room Cage',        'cages', 500000, 'per unit',
 'An 8-compartment cage unit for a small breeding setup.', '{"8 rooms"}', null, 30, true),
('cage-16-rooms',    '16-Room Cage',       'cages', 700000, 'per unit',
 'A 16-compartment cage unit for a growing rabbitry.', '{"16 rooms"}', null, 40, true),
('cage-20-rooms',    '20-Room Cage',       'cages', 900000, 'per unit',
 'A 20-compartment cage unit for commercial-scale production.', '{"20 rooms"}', null, 50, true),
-- ACCESSORIES
('nipple-drinker',   'Nipple Drinker',     'accessories', 1500, 'each',
 'Clean, low-waste drinking nipple for automatic water lines.', '{}', null, 10, true),
('j-feeder',         'J-Feeder',           'accessories', 3000, 'each',
 'Hangs on the outside of the cage, so you can refill feed without opening the door.', '{}', null, 20, true),
('drinker-feeder',   'Drinker / Feeder',   'accessories', 3000, 'each',
 'A simple drinker or feeder for everyday use in any cage.', '{}', null, 30, true),
-- MANURE & URINE
('manure-bag-25kg',  'Rabbit Manure (25kg bag)', 'manure', 6000, 'per 25kg bag',
 'Organic rabbit manure for gardens, nurseries and farms.', '{"25kg bag"}', null, 10, true),
('rabbit-urine-1l',  'Rabbit Urine (1 litre)',   'manure', 1000, 'per litre',
 'Rabbit urine, used as an organic liquid fertiliser.', '{"1 litre"}', null, 20, true)
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  price = excluded.price,
  unit = excluded.unit,
  description = excluded.description,
  specs = excluded.specs,
  sort_order = excluded.sort_order,
  active = true;

-- Hide the old placeholder supplies these replace (kept for old order history)
update products set active = false
 where slug in ('tiered-hutch-3-level', 'nipple-waterer-set', 'single-doe-cage',
                'grow-out-colony-pen', 'mobile-tractor-pen', 'manure-tonne-bulk',
                'gravity-feeder', 'handling-carrier');
