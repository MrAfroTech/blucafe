-- ===========================================================================
-- 005_events.sql — events and private-event inquiries (shared, multi-client).
-- Run after db/schema.sql and 002–004. Additive and idempotent: safe to re-run,
-- changes nothing for clients that don't use events.
--
-- * client_events: what the public Events page lists. The public may read
--   only published events of active clients; the site's /api/events returns
--   only those whose end is still in the future.
-- * client_event_inquiries: private-event / party requests from the Events
--   page form. Written only by the server (service role) via
--   /api/event-inquiries. The public cannot read or write it; staff of the
--   client can read their own.
-- ===========================================================================

create table if not exists public.client_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 140),
  description text check (description is null or length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  image_url text check (image_url is null or image_url ~ '^(https://|/)'),
  price_text text check (price_text is null or length(price_text) <= 60),
  cta_label text check (cta_label is null or length(cta_label) <= 40),
  cta_url text check (cta_url is null or cta_url ~ '^https://'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index if not exists client_events_upcoming_idx on public.client_events (client_id, is_published, ends_at);

drop trigger if exists client_events_touch on public.client_events;
create trigger client_events_touch before update on public.client_events
  for each row execute function public.ordering_touch_updated_at();

alter table public.client_events enable row level security;

drop policy if exists client_events_public_read on public.client_events;
create policy client_events_public_read on public.client_events
  for select to anon, authenticated
  using (is_published and exists (select 1 from public.clients c where c.id = client_id and c.status = 'active'));

drop policy if exists client_events_member_read on public.client_events;
create policy client_events_member_read on public.client_events
  for select to authenticated using (public.ordering_is_client_member(client_id));

-- Writes go through the server (service role) after the staff check.
revoke insert, update, delete on public.client_events from anon, authenticated;

create table if not exists public.client_event_inquiries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  first_name text not null check (length(btrim(first_name)) between 1 and 60),
  last_name text not null check (length(btrim(last_name)) between 1 and 60),
  email text not null check (length(email) between 5 and 120),
  phone text not null check (length(phone) between 7 and 30),
  event_date date not null,
  start_time time,
  party_size integer not null check (party_size between 1 and 500),
  event_type text not null check (event_type in ('birthday', 'corporate', 'celebration', 'other')),
  area_preference text check (area_preference is null or length(area_preference) <= 120),
  message text check (message is null or length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'declined')),
  owner_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists client_event_inquiries_client_idx on public.client_event_inquiries (client_id, created_at desc);

drop trigger if exists client_event_inquiries_touch on public.client_event_inquiries;
create trigger client_event_inquiries_touch before update on public.client_event_inquiries
  for each row execute function public.ordering_touch_updated_at();

alter table public.client_event_inquiries enable row level security;

-- No public policy: guests' contact details are never readable with the anon key.
drop policy if exists client_event_inquiries_member_read on public.client_event_inquiries;
create policy client_event_inquiries_member_read on public.client_event_inquiries
  for select to authenticated using (public.ordering_is_client_member(client_id));

revoke insert, update, delete on public.client_event_inquiries from anon, authenticated;

-- Where new-inquiry emails go (the owner). Null = not emailed.
alter table public.clients add column if not exists events_notify_email text
  check (events_notify_email is null or events_notify_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$');

-- Event photos/flyers uploaded from the staff dashboard. Public bucket (the
-- images are shown on the public Events page); uploads only through the
-- server (service role) after the staff check, under <client slug>/.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('client-event-images', 'client-event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
