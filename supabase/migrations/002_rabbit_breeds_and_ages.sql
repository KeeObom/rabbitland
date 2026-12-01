-- Rabbit breeds sold by AGE GROUP (sets the price) and SEX (same price).
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Safe to re-run.

-- ── Age groups and their prices (edit later in Admin → Rabbit prices) ──
create table if not exists rabbit_stages (
  id          text primary key,              -- weaner / grower / mature / older
  label       text not null,
  age_label   text not null,
  price       integer not null check (price >= 0),
  sort_order  integer not null default 0
);
alter table rabbit_stages enable row level security;

insert into rabbit_stages (id, label, age_label, price, sort_order) values
  ('weaner', 'Weaner',  '6–8 weeks',   15000, 1),
  ('grower', 'Grower',  '2–4 months',  20000, 2),
  ('mature', 'Mature',  '5–6 months',  35000, 3),
  ('older',  'Older',   'Over 6 months', 45000, 4)
on conflict (id) do nothing;

-- ── How many of each breed / age / sex are available ──
-- No row (or stock = null) means "available, not counted".
-- 0 means none available.
create table if not exists rabbit_stock (
  product_slug text not null references products(slug) on update cascade on delete cascade,
  stage        text not null references rabbit_stages(id),
  sex          text not null check (sex in ('buck', 'doe')),
  stock        integer check (stock is null or stock >= 0),
  primary key (product_slug, stage, sex)
);
alter table rabbit_stock enable row level security;

-- ── Hide the old placeholder rabbit products ──
update products set active = false
 where category = 'rabbits'
   and slug in ('nzw-weaner-8wk', 'californian-breeding-doe', 'nzw-breeding-buck', 'starter-trio');

-- ── The 13 breeds (descriptions are starters — edit in Admin → Products) ──
insert into products (slug, name, category, price, unit, description, specs, stock, breed, sort_order) values
('new-zealand', 'New Zealand', 'rabbits', 15000, 'per rabbit',
 'The classic commercial meat rabbit: fast-growing, calm and easy to manage. A reliable choice for a first rabbitry.',
 '{"Fast growth","Calm temperament","Popular for meat production"}', null, 'New Zealand', 1),
('new-zealand-broken', 'New Zealand Broken', 'rabbits', 15000, 'per rabbit',
 'New Zealand rabbits with a broken (patched) coat: the same strong growth with distinctive markings.',
 '{"Fast growth","Patched coat"}', null, 'New Zealand Broken', 2),
('hyla', 'Hyla', 'rabbits', 15000, 'per rabbit',
 'A commercial meat line bred for quick growth and large litters.',
 '{"Commercial meat line","Quick growth"}', null, 'Hyla', 3),
('american-chinchilla', 'American Chinchilla', 'rabbits', 15000, 'per rabbit',
 'A large chinchilla-coloured breed with good body size, valued for both meat and breeding.',
 '{"Large body","Chinchilla colouring"}', null, 'American Chinchilla', 4),
('standard-chinchilla', 'Standard Chinchilla', 'rabbits', 15000, 'per rabbit',
 'The smaller chinchilla breed, with the soft grey-blue coat chinchillas are known for.',
 '{"Compact size","Soft chinchilla coat"}', null, 'Standard Chinchilla', 5),
('palomino', 'Palomino', 'rabbits', 15000, 'per rabbit',
 'A golden-coated, gentle breed that grows well and is easy to handle.',
 '{"Golden coat","Gentle"}', null, 'Palomino', 6),
('american-sable', 'American Sable', 'rabbits', 15000, 'per rabbit',
 'A rich sepia-brown breed with darker points, popular with breeders and as pets.',
 '{"Sable colouring","Medium size"}', null, 'American Sable', 7),
('japanese-harlequin', 'Japanese Harlequin', 'rabbits', 15000, 'per rabbit',
 'A striking harlequin breed with a bold patched pattern in orange and darker tones.',
 '{"Harlequin pattern","Eye-catching coat"}', null, 'Japanese Harlequin', 8),
('magpie-harlequin', 'Magpie Harlequin', 'rabbits', 15000, 'per rabbit',
 'The harlequin pattern in black or dark tones with white: a distinctive, friendly breed.',
 '{"Harlequin pattern","Black and white tones"}', null, 'Magpie Harlequin', 9),
('chestnut', 'Chestnut', 'rabbits', 15000, 'per rabbit',
 'Warm chestnut-brown coat. A hardy, all-round rabbit.',
 '{"Chestnut coat","Hardy"}', null, 'Chestnut', 10),
('dutch', 'Dutch', 'rabbits', 15000, 'per rabbit',
 'Small and friendly, with the classic two-tone Dutch markings. Great for pets and small setups.',
 '{"Classic two-tone markings","Small and friendly"}', null, 'Dutch', 11),
('english-spotted', 'English Spotted', 'rabbits', 15000, 'per rabbit',
 'An active breed with a spotted coat and a butterfly-shaped nose marking.',
 '{"Spotted coat","Active"}', null, 'English Spotted', 12),
('angora', 'Angora', 'rabbits', 15000, 'per rabbit',
 'The wool rabbit: a long, soft coat that needs regular grooming. A special-interest breed.',
 '{"Long wool coat","Needs regular grooming"}', null, 'Angora', 13)
on conflict (slug) do nothing;

-- ── Payment fulfilment now also reduces breed/age/sex stock ──
create or replace function fulfil_order(p_reference text, p_amount_kobo integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_items jsonb;
  v_item  jsonb;
begin
  update orders
     set status = 'paid', paid_at = now()
   where reference = p_reference
     and status = 'pending'
     and total * 100 = p_amount_kobo
  returning items into v_items;

  if v_items is null then
    return false;
  end if;

  for v_item in select * from jsonb_array_elements(v_items) loop
    if coalesce(v_item->>'stage', '') <> '' then
      update rabbit_stock
         set stock = greatest(stock - (v_item->>'quantity')::int, 0)
       where product_slug = v_item->>'slug'
         and stage = v_item->>'stage'
         and sex = v_item->>'sex'
         and stock is not null;
    else
      update products
         set stock = greatest(stock - (v_item->>'quantity')::int, 0)
       where slug = v_item->>'slug'
         and stock is not null;
    end if;
  end loop;

  return true;
end;
$$;

revoke execute on function fulfil_order(text, integer) from public, anon, authenticated;
