-- GAVALTER / JARVIS — Supabase PostgreSQL Schema
-- Paste and run this file in your Supabase project's SQL Editor.
-- Matches the data types inside src/data/repository.ts.

create table if not exists public.approvals (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('Quote Reply', 'Payment Reminder', 'Dispatch Update', 'Price Approval')),
  company text not null,
  contact_name text not null,
  location text not null,
  subject text not null,
  channel text not null check (channel in ('WhatsApp draft', 'Email draft', 'Internal note')),
  draft_body text not null,
  estimated_value_ugx bigint not null default 0,
  created_at_label text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_at text,
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  company text not null,
  contact_name text not null,
  location text not null,
  phone text not null,
  channel text not null check (channel in ('WhatsApp', 'Email', 'Phone note')),
  equipment_category text not null check (equipment_category in ('Coding', 'Sealing', 'Filling', 'Packaging')),
  subject text not null,
  incoming_text text not null,
  draft_reply text not null,
  received_at text not null,
  is_today boolean not null default false,
  status text not null default 'new' check (status in ('new', 'draft_ready', 'approved', 'archived')),
  estimated_value_ugx bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.follow_ups (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  contact_name text not null,
  company text not null,
  location text not null,
  phone text not null,
  next_action text not null,
  due_date date not null,
  due_label text not null,
  equipment_ref text not null,
  status text not null default 'upcoming' check (status in ('due_today', 'overdue', 'upcoming', 'done')),
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  order_number text not null unique,
  company text not null,
  contact_name text not null,
  location text not null,
  equipment text not null,
  category text not null check (category in ('Coding', 'Sealing', 'Filling', 'Packaging')),
  status text not null default 'Quoted' check (status in ('Quoted', 'Deposit Paid', 'In Transit', 'Delivered', 'Paid')),
  total_price_ugx bigint not null default 0,
  amount_paid_ugx bigint not null default 0,
  equipment_cost_ugx bigint not null default 0,
  freight_clearing_ugx bigint not null default 0,
  local_delivery_ugx bigint not null default 0,
  order_date date not null default current_date,
  received_today_ugx bigint not null default 0,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.jarvis_notes (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  sender text not null check (sender in ('user', 'jarvis')),
  text text not null,
  timestamp_label text not null,
  is_simulated boolean not null default true,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on every table
alter table public.approvals enable row level security;
alter table public.enquiries enable row level security;
alter table public.follow_ups enable row level security;
alter table public.orders enable row level security;
alter table public.jarvis_notes enable row level security;

-- Owner-scoped policies (authenticated users access their own workspace records)
create policy "approvals_owner_all" on public.approvals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "enquiries_owner_all" on public.enquiries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "follow_ups_owner_all" on public.follow_ups
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "orders_owner_all" on public.orders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "jarvis_notes_owner_all" on public.jarvis_notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
