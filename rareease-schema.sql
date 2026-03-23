-- ══════════════════════════════════════════════════════════════════
--  RARE EASE — Complete Database Schema
--  Run this entire file in Supabase SQL Editor → New Query
--  All tables, indexes, RLS policies, functions in one shot
-- ══════════════════════════════════════════════════════════════════

-- ── Extensions ────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── profiles ──────────────────────────────────────────────────────
create table public.profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  full_name   text,
  phone       text,
  email       text,
  avatar_url  text,
  created_at  timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── categories ────────────────────────────────────────────────────
create table public.categories (
  id            text primary key,
  slug          text unique not null,
  name          text not null,
  label         text not null,
  description   text,
  hero_badge    text,
  card_class    text default 'card-street',
  pattern_class text default 'card-pattern-1',
  is_active     boolean default true,
  sort_order    integer default 0,
  created_at    timestamptz default now()
);

-- ── products ──────────────────────────────────────────────────────
create table public.products (
  id             text primary key,
  category_id    text references categories(id),
  name           text not null,
  slug           text unique not null,
  tagline        text,
  description    text,
  price          integer not null,
  original_price integer,
  badge          text,
  is_featured    boolean default false,
  is_active      boolean default true,
  created_at     timestamptz default now()
);

create index on products(category_id);
create index on products(is_active);
create index on products(is_featured);
create index on products(created_at desc);

-- ── product_media ─────────────────────────────────────────────────
create table public.product_media (
  id          uuid default gen_random_uuid() primary key,
  product_id  text references products(id) on delete cascade,
  url         text not null,
  type        text default 'image',
  position    integer default 0,
  alt_text    text,
  created_at  timestamptz default now()
);

create index on product_media(product_id);

-- ── variants ──────────────────────────────────────────────────────
create table public.variants (
  id          text primary key,
  product_id  text references products(id) on delete cascade,
  size        text not null check (size in ('XS','S','M','L','XL','XXL')),
  sku         text unique,
  created_at  timestamptz default now()
);

create index on variants(product_id);

-- ── inventory ─────────────────────────────────────────────────────
create table public.inventory (
  id          uuid default gen_random_uuid() primary key,
  variant_id  text references variants(id) on delete cascade unique,
  quantity    integer default 0 check (quantity >= 0),
  reserved    integer default 0 check (reserved >= 0),
  updated_at  timestamptz default now()
);

-- ── addresses ─────────────────────────────────────────────────────
create table public.addresses (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users(id) on delete cascade,
  label       text,
  name        text not null,
  line1       text not null,
  line2       text,
  city        text not null,
  state       text not null,
  pincode     text not null,
  phone       text,
  is_default  boolean default false,
  created_at  timestamptz default now()
);

create index on addresses(user_id);

-- ── coupons ───────────────────────────────────────────────────────
create table public.coupons (
  id          uuid default gen_random_uuid() primary key,
  code        text unique not null,
  type        text not null check (type in ('percent','flat')),
  value       integer not null,
  min_order   integer default 0,
  max_uses    integer default 9999,
  used_count  integer default 0,
  active      boolean default true,
  expires_at  timestamptz,
  created_at  timestamptz default now()
);

-- ── orders ────────────────────────────────────────────────────────
create table public.orders (
  id                  text primary key,
  user_id             uuid references auth.users(id) on delete set null,
  status              text default 'pending'
    check (status in ('pending','processing','shipped','delivered','cancelled','refunded')),
  payment_status      text default 'pending'
    check (payment_status in ('pending','paid','failed','refunded')),
  payment_method      text default 'online'
    check (payment_method in ('online','cod')),
  razorpay_order_id   text,
  razorpay_payment_id text,
  coupon_code         text,
  discount_amount     integer default 0,
  subtotal            integer not null,
  shipping            integer default 0,
  total               integer not null,
  shipping_address    jsonb not null,
  tracking_number     text,
  courier             text,
  notes               text,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create index on orders(user_id);
create index on orders(status);
create index on orders(payment_status);
create index on orders(created_at desc);
create index on orders(razorpay_order_id);

-- ── order_items ───────────────────────────────────────────────────
create table public.order_items (
  id          uuid default gen_random_uuid() primary key,
  order_id    text references orders(id) on delete cascade,
  product_id  text references products(id) on delete set null,
  variant_id  text references variants(id) on delete set null,
  quantity    integer not null check (quantity > 0),
  price       integer not null
);

create index on order_items(order_id);

-- ── reviews ───────────────────────────────────────────────────────
create table public.reviews (
  id                   uuid default gen_random_uuid() primary key,
  product_id           text references products(id) on delete cascade,
  user_id              uuid references auth.users(id) on delete set null,
  order_id             text references orders(id) on delete set null,
  rating               integer not null check (rating between 1 and 5),
  title                text,
  body                 text not null,
  is_verified_purchase boolean default false,
  is_approved          boolean default false,
  created_at           timestamptz default now()
);

create index on reviews(product_id);
create index on reviews(is_approved);

-- ── review_images ─────────────────────────────────────────────────
create table public.review_images (
  id          uuid default gen_random_uuid() primary key,
  review_id   uuid references reviews(id) on delete cascade,
  url         text not null
);

-- ── wishlists ─────────────────────────────────────────────────────
create table public.wishlists (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users(id) on delete cascade,
  product_id  text references products(id) on delete cascade,
  created_at  timestamptz default now(),
  unique(user_id, product_id)
);

create index on wishlists(user_id);

-- ── exchange_requests ─────────────────────────────────────────────
create table public.exchange_requests (
  id             uuid default gen_random_uuid() primary key,
  order_id       text references orders(id) on delete cascade,
  user_id        uuid references auth.users(id) on delete set null,
  type           text not null check (type in ('exchange','cancellation')),
  reason         text not null,
  reason_label   text,
  items          jsonb,
  want_size      text,
  status         text default 'pending'
    check (status in ('pending','approved','rejected','completed')),
  delivered_at   timestamptz,
  within_window  boolean default true,
  shipping_by    text default 'customer' check (shipping_by in ('rareease','customer')),
  proof_note     text,
  admin_note     text,
  requested_at   timestamptz default now()
);

create index on exchange_requests(order_id);
create index on exchange_requests(status);

-- ── notify_me ─────────────────────────────────────────────────────
create table public.notify_me (
  id          uuid default gen_random_uuid() primary key,
  product_id  text references products(id) on delete cascade,
  variant_id  text references variants(id) on delete cascade,
  email       text not null,
  size        text,
  notified    boolean default false,
  created_at  timestamptz default now(),
  unique(variant_id, email)
);

-- ══════════════════════════════════════════════════════════════════
--  FUNCTIONS
-- ══════════════════════════════════════════════════════════════════

-- Decrement inventory after payment (called from /api/payments/verify)
create or replace function decrement_inventory(p_variant_id text, p_qty integer)
returns void as $$
  update inventory
  set quantity   = greatest(0, quantity - p_qty),
      updated_at = now()
  where variant_id = p_variant_id;
$$ language sql security definer;

-- Auto-update orders.updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger orders_updated_at
  before update on orders
  for each row execute procedure update_updated_at();

-- ══════════════════════════════════════════════════════════════════
--  ROW LEVEL SECURITY
-- ══════════════════════════════════════════════════════════════════

alter table profiles          enable row level security;
alter table addresses         enable row level security;
alter table orders            enable row level security;
alter table order_items       enable row level security;
alter table wishlists         enable row level security;
alter table reviews           enable row level security;
alter table review_images     enable row level security;
alter table exchange_requests enable row level security;
alter table notify_me         enable row level security;
alter table products          enable row level security;
alter table categories        enable row level security;
alter table variants          enable row level security;
alter table inventory         enable row level security;
alter table product_media     enable row level security;
alter table coupons           enable row level security;

-- Profiles: own data only
create policy "own profile"
  on profiles for all using (auth.uid() = id);

-- Addresses: own data only
create policy "own addresses"
  on addresses for all using (auth.uid() = user_id);

-- Orders: users see only their own; service role sees all
create policy "own orders select"
  on orders for select using (auth.uid() = user_id);
create policy "insert order"
  on orders for insert with check (auth.uid() = user_id or user_id is null);

-- Order items: readable if parent order belongs to user
create policy "own order items"
  on order_items for select
  using (order_id in (select id from orders where user_id = auth.uid()));

-- Wishlists: own data only
create policy "own wishlist"
  on wishlists for all using (auth.uid() = user_id);

-- Reviews: read all approved, insert/update own
create policy "read approved reviews"
  on reviews for select using (is_approved = true);
create policy "insert own review"
  on reviews for insert with check (auth.uid() = user_id);

-- Review images: readable if parent review is approved
create policy "read review images"
  on review_images for select
  using (review_id in (select id from reviews where is_approved = true));

-- Exchange requests: own data only
create policy "own exchange requests"
  on exchange_requests for all using (auth.uid() = user_id);

-- Notify me: own data only
create policy "own notify me"
  on notify_me for all using (email = (select email from auth.users where id = auth.uid()));

-- Public reads for product catalogue
create policy "public read products"   on products    for select using (is_active = true);
create policy "public read categories" on categories  for select using (is_active = true);
create policy "public read variants"   on variants    for select using (true);
create policy "public read inventory"  on inventory   for select using (true);
create policy "public read media"      on product_media for select using (true);

-- Coupons: no direct client access (validated server-side only)
-- service_role key used in API routes bypasses RLS

-- ══════════════════════════════════════════════════════════════════
--  SEED CATEGORIES
-- ══════════════════════════════════════════════════════════════════

insert into categories (id, slug, name, label, description, hero_badge, card_class, pattern_class) values
  ('cat-1','mens-oversized','Men''s Oversized T-Shirt','Men''s','Premium oversized tees for men.','MOT','card-street','card-pattern-1'),
  ('cat-2','womens-oversized','Women''s Oversized T-Shirt','Women''s','Premium oversized tees for women.','WOT','card-women','card-pattern-2'),
  ('cat-3','mens-sleeveless','Men''s Sleeveless T-Shirt','Men''s','Sleeveless tees for men.','MSL','card-drift','card-pattern-3'),
  ('cat-4','womens-sleeveless','Women''s Sleeveless T-Shirt','Women''s','Sleeveless tees for women.','WSL','card-archive','card-pattern-4'),
  ('cat-5','mens-combo','Men''s Combo','Men''s · 2-Piece Set','Matching sets for men.','MC','card-minimal','card-pattern-1'),
  ('cat-6','womens-combo','Women''s Combo','Women''s · 2-Piece Set','Matching sets for women.','WC','card-oversized','card-pattern-2')
on conflict (id) do nothing;
