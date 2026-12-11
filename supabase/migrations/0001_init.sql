-- ════════════════════════════════════════════════════════════════════
-- ASMÉ COUTURE — initial schema (PostgreSQL 15+ / Supabase)
-- All access goes through the Next.js server using DATABASE_URL.
-- RLS is enabled on every table with NO policies for anon/authenticated,
-- so the public Supabase Data API cannot read or write anything.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists citext;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- ─── Helpers ─────────────────────────────────────────────────────────
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ─── Roles, users, profiles, sessions ───────────────────────────────
create table roles (
  code text primary key,
  description text not null
);
insert into roles (code, description) values
  ('customer', 'Shopper account'),
  ('staff', 'Store staff: orders, requests, appointments'),
  ('admin', 'Full administrative access');

create table users (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  password_hash text not null,
  role text not null default 'customer' references roles(code),
  is_active boolean not null default true,
  email_verified_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger users_updated before update on users for each row execute function set_updated_at();

create table profiles (
  user_id uuid primary key references users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  birthday date,
  preferred_locale text not null default 'en' check (preferred_locale in ('en','bn')),
  loyalty_points integer not null default 0 check (loyalty_points >= 0),
  lifetime_spend numeric(12,2) not null default 0 check (lifetime_spend >= 0),
  membership_tier text not null default 'classic' check (membership_tier in ('classic','gold','platinum','elite')),
  marketing_opt_in boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on profiles for each row execute function set_updated_at();

create table sessions (
  id text primary key,                 -- SHA-256 of the cookie token; raw token never stored
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  user_agent text,
  ip text,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions(user_id);
create index sessions_expiry_idx on sessions(expires_at);

create table password_reset_tokens (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  district text not null,
  area text not null,
  address_line text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index addresses_user_idx on addresses(user_id);
create unique index addresses_one_default on addresses(user_id) where is_default;

-- ─── Catalogue ──────────────────────────────────────────────────────
create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  name_bn text,
  tagline text,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  name_bn text,
  tagline text,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  early_access_tier text check (early_access_tier in ('gold','platinum','elite')),
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  name_bn text,
  sku_base text not null unique,
  category_id uuid not null references categories(id) on delete restrict,
  short_description text,
  description text,
  story text,
  fabric text not null,
  weave text,
  origin text,
  occasions text[] not null default '{}',
  length_m numeric(4,2) check (length_m is null or length_m > 0),
  width_m numeric(4,2) check (width_m is null or width_m > 0),
  weight_g integer check (weight_g is null or weight_g > 0),
  blouse_included boolean not null default false,
  blouse_info text,
  care_instructions text,
  base_price numeric(12,2) not null check (base_price > 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price > base_price),
  is_new boolean not null default false,
  is_bestseller boolean not null default false,
  is_limited boolean not null default false,
  limited_edition_size integer check (limited_edition_size is null or limited_edition_size > 0),
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','active','archived')),
  video_url text,
  meta_title text,
  meta_description text,
  search_vector tsvector generated always as (
    to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(fabric,'') || ' ' || coalesce(weave,'') || ' ' ||
      coalesce(origin,'') || ' ' || coalesce(short_description,'') || ' ' || coalesce(sku_base,''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger products_updated before update on products for each row execute function set_updated_at();
create index products_category_idx on products(category_id);
create index products_status_idx on products(status);
create index products_price_idx on products(base_price);
create index products_search_idx on products using gin(search_vector);
create index products_name_trgm_idx on products using gin(name gin_trgm_ops);
create index products_occasions_idx on products using gin(occasions);

create table product_collections (
  product_id uuid not null references products(id) on delete cascade,
  collection_id uuid not null references collections(id) on delete cascade,
  primary key (product_id, collection_id)
);
create index product_collections_collection_idx on product_collections(collection_id);

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null unique,
  color_name text not null,
  color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  price_override numeric(12,2) check (price_override is null or price_override > 0),
  stock integer not null default 0 check (stock >= 0),           -- DB-level oversell guard
  low_stock_threshold integer not null default 2 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, color_name)
);
create index variants_product_idx on product_variants(product_id);
create index variants_low_stock_idx on product_variants(stock) where is_active;

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  url text not null,
  alt text not null default '',
  kind text not null default 'drape' check (kind in ('drape','body','border','pallu','detail','blouse','model')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on product_images(product_id, sort_order);

create table inventory_movements (
  id bigserial primary key,
  variant_id uuid not null references product_variants(id) on delete cascade,
  change integer not null check (change <> 0),
  stock_after integer not null check (stock_after >= 0),
  reason text not null check (reason in ('initial','restock','adjustment','order','order_cancelled','return','damaged')),
  reference text,
  actor_id uuid references users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index inventory_variant_idx on inventory_movements(variant_id, created_at desc);

-- ─── Carts & wishlists ──────────────────────────────────────────────
create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete cascade,
  token_hash text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or token_hash is not null)
);
create trigger carts_updated before update on carts for each row execute function set_updated_at();

create table cart_items (
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 10),
  added_at timestamptz not null default now(),
  primary key (cart_id, variant_id)
);

create table wishlists (
  user_id uuid not null references users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ─── Promotions ─────────────────────────────────────────────────────
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique check (code ~ '^[A-Za-z0-9_-]{3,32}$'),
  description text,
  discount_type text not null check (discount_type in ('percent','fixed','free_delivery')),
  value numeric(12,2) not null default 0 check (value >= 0),
  min_order_amount numeric(12,2) not null default 0 check (min_order_amount >= 0),
  max_discount numeric(12,2) check (max_discount is null or max_discount > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  per_user_limit integer check (per_user_limit is null or per_user_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  members_only_tier text check (members_only_tier in ('gold','platinum','elite')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or value <= 90),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  initial_value numeric(12,2) not null check (initial_value > 0),
  balance numeric(12,2) not null check (balance >= 0),
  purchaser_user_id uuid references users(id) on delete set null,
  recipient_name text,
  recipient_email citext,
  message text,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (balance <= initial_value)
);

-- ─── Orders & payments ──────────────────────────────────────────────
create sequence order_number_seq start 10001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references users(id) on delete set null,
  email citext not null,
  full_name text not null,
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  district text not null,
  area text not null,
  address_line text not null,
  delivery_method text not null check (delivery_method in ('standard','express','pickup')),
  notes text,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  delivery_charge numeric(12,2) not null default 0 check (delivery_charge >= 0),
  gift_card_amount numeric(12,2) not null default 0 check (gift_card_amount >= 0),
  total numeric(12,2) not null check (total >= 0),
  coupon_id uuid references coupons(id) on delete set null,
  coupon_code text,
  payment_method text not null check (payment_method in ('cod','sslcommerz')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','pending','paid','failed','refunded','partially_refunded')),
  status text not null default 'pending'
    check (status in ('pending','confirmed','processing','shipped','delivered','cancelled','return_requested','returned')),
  courier text,
  tracking_number text,
  stock_restored boolean not null default false,
  points_awarded integer not null default 0,
  cancel_reason text,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total = subtotal - discount + delivery_charge - gift_card_amount)
);
create trigger orders_updated before update on orders for each row execute function set_updated_at();
create index orders_user_idx on orders(user_id, created_at desc);
create index orders_status_idx on orders(status);
create index orders_created_idx on orders(created_at desc);
create index orders_payment_status_idx on orders(payment_status);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  color_name text not null,
  sku text not null,
  image_url text,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null check (line_total = unit_price * quantity)
);
create index order_items_order_idx on order_items(order_id);
create index order_items_product_idx on order_items(product_id);

create table order_status_history (
  id bigserial primary key,
  order_id uuid not null references orders(id) on delete cascade,
  status text not null,
  note text,
  actor_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_history_idx on order_status_history(order_id, created_at);

create table coupon_redemptions (
  id bigserial primary key,
  coupon_id uuid not null references coupons(id) on delete cascade,
  order_id uuid not null unique references orders(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  email citext not null,
  amount numeric(12,2) not null check (amount >= 0),
  created_at timestamptz not null default now()
);
create index coupon_redemptions_idx on coupon_redemptions(coupon_id, email);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null check (provider in ('cod','sslcommerz','manual')),
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'BDT',
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled','refunded')),
  tran_id text unique,
  val_id text,
  card_type text,
  bank_tran_id text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger payments_updated before update on payments for each row execute function set_updated_at();
create index payments_order_idx on payments(order_id);

create table payment_transactions (
  id bigserial primary key,
  payment_id uuid references payments(id) on delete cascade,
  event text not null check (event in ('init','ipn','validate','redirect_success','redirect_fail','redirect_cancel','manual_verify','refund')),
  verified boolean not null default false,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index payment_transactions_payment_idx on payment_transactions(payment_id, created_at);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  reason text not null,
  status text not null default 'requested' check (status in ('requested','approved','rejected','processed')),
  restock boolean not null default false,
  actor_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ─── Loyalty ────────────────────────────────────────────────────────
create table loyalty_transactions (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  points integer not null check (points <> 0),
  reason text not null check (reason in ('purchase','birthday','bonus','redeem','reversal','adjustment')),
  order_id uuid references orders(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index loyalty_user_idx on loyalty_transactions(user_id, created_at desc);

-- ─── Engagement ─────────────────────────────────────────────────────
create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text check (title is null or char_length(title) <= 120),
  body text not null check (char_length(body) between 10 and 2000),
  is_verified_purchase boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_idx on reviews(product_id, status);

create table custom_orders (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique,
  user_id uuid references users(id) on delete set null,
  full_name text not null,
  email citext not null,
  phone text not null,
  fabric text not null,
  base_color text not null,
  border_style text,
  embroidery text,
  pallu_design text,
  blouse_design text,
  occasion text,
  budget_min numeric(12,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(12,2),
  needed_by date,
  instructions text,
  reference_images text[] not null default '{}',
  status text not null default 'new'
    check (status in ('new','reviewing','quoted','accepted','in_production','completed','declined','cancelled')),
  quoted_amount numeric(12,2) check (quoted_amount is null or quoted_amount > 0),
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (budget_max is null or budget_min is null or budget_max >= budget_min)
);
create trigger custom_orders_updated before update on custom_orders for each row execute function set_updated_at();
create index custom_orders_status_idx on custom_orders(status, created_at desc);
create index custom_orders_user_idx on custom_orders(user_id);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  full_name text not null,
  email citext not null,
  phone text not null,
  appointment_type text not null check (appointment_type in ('bridal_consultation','styling_session','custom_design','boutique_visit')),
  mode text not null default 'in_store' check (mode in ('in_store','video_call')),
  preferred_date date not null,
  preferred_slot text not null,
  wedding_date date,
  notes text,
  status text not null default 'requested' check (status in ('requested','confirmed','completed','cancelled','no_show')),
  admin_note text,
  created_at timestamptz not null default now()
);
create index appointments_date_idx on appointments(preferred_date, status);
create index appointments_user_idx on appointments(user_id);

create table newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  locale text not null default 'en',
  status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')),
  created_at timestamptz not null default now()
);

create table notifications (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, created_at desc);

create table support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  product_id uuid references products(id) on delete set null,
  full_name text not null,
  email citext not null,
  phone text,
  subject text not null,
  message text not null check (char_length(message) between 5 and 4000),
  status text not null default 'open' check (status in ('open','replied','closed')),
  admin_reply text,
  created_at timestamptz not null default now()
);
create index support_status_idx on support_messages(status, created_at desc);

-- ─── Content ────────────────────────────────────────────────────────
create table blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  excerpt text,
  body text not null,                       -- Markdown-lite (paragraphs + ## headings)
  cover_url text,
  section text not null default 'journal' check (section in ('journal','lookbook','care','bridal','fabric')),
  author text not null default 'ASMÉ Atelier',
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger blog_posts_updated before update on blog_posts for each row execute function set_updated_at();
create index blog_posts_published_idx on blog_posts(status, published_at desc);

create table store_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table audit_logs (
  id bigserial primary key,
  actor_id uuid references users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  ip text,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on audit_logs(created_at desc);
create index audit_logs_entity_idx on audit_logs(entity, entity_id);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);

-- ─── Lock down the Supabase Data API ────────────────────────────────
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon, authenticated';
    execute 'revoke all on all sequences in schema public from anon, authenticated';
  end if;
end $$;
