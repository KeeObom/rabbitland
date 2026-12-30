-- Counts taps on the site's WhatsApp buttons (bubble, "Order on WhatsApp", etc.).
-- Run once in Supabase: SQL Editor → New query → paste → Run. Safe to re-run.
-- No personal details are stored: only the page, which button and the
-- pre-filled message text (e.g. which rabbit they asked about).

create table if not exists whatsapp_taps (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  page        text not null,          -- e.g. /product/new-zealand
  source      text not null,          -- bubble / order / availability / checkout / training / contact / other
  message     text                    -- the pre-filled WhatsApp message
);
create index if not exists whatsapp_taps_created_idx on whatsapp_taps (created_at desc);
alter table whatsapp_taps enable row level security;
