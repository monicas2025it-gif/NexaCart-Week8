-- NexaCart database setup. Run this file in the Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text,
  address_line text,
  city text,
  state text,
  postal_code text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;
update public.profiles p set email = u.email
from auth.users u where p.id = u.id and p.email is distinct from u.email;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  sku text unique,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_url text,
  image_urls jsonb not null default '[]'::jsonb check (jsonb_typeof(image_urls) = 'array'),
  rating numeric(2,1) not null default 0 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  sold_count integer not null default 0 check (sold_count >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'processing' check (status in ('processing', 'shipped', 'delivered', 'cancelled')),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping_amount numeric(12,2) not null default 0 check (shipping_amount >= 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  payment_method text not null default 'cash_on_delivery' check (payment_method = 'cash_on_delivery'),
  shipping_name text not null,
  phone text not null,
  address_line text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.return_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null constraint return_requests_order_id_fkey references public.orders(id) on delete cascade,
  order_item_id uuid not null unique constraint return_requests_order_item_id_fkey references public.order_items(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  quantity integer not null check (quantity > 0),
  reason text not null check (reason in ('damaged', 'wrong_item', 'not_as_described', 'changed_mind', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_item_id uuid not null unique references public.order_items(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) between 2 and 2000),
  created_at timestamptz not null default now()
);

create or replace view public.product_reviews_public as
select id, product_id, rating, comment, created_at
from public.product_reviews;

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,30}$'),
  description text,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  min_order_amount numeric(12,2) not null default 0 check (min_order_amount >= 0),
  max_discount_amount numeric(12,2) check (max_discount_amount is null or max_discount_amount > 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  usage_count integer not null default 0 check (usage_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type <> 'percentage' or discount_value <= 100)
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'NexaCart',
  support_email text,
  support_phone text,
  free_shipping_threshold numeric(12,2) not null default 1999 check (free_shipping_threshold >= 0),
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

create index if not exists products_category_active_idx on public.products(category_id, is_active);
create index if not exists products_featured_idx on public.products(is_featured) where is_active;
create index if not exists products_created_at_idx on public.products(created_at desc);
create index if not exists cart_items_user_idx on public.cart_items(user_id);
create index if not exists wishlist_items_user_idx on public.wishlist_items(user_id);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists return_requests_user_created_idx on public.return_requests(user_id, created_at desc);
create index if not exists return_requests_status_idx on public.return_requests(status, created_at desc);
create index if not exists product_reviews_product_created_idx on public.product_reviews(product_id, created_at desc);
create index if not exists product_reviews_user_idx on public.product_reviews(user_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;
  return jsonb_build_object(
    'total_sales', coalesce((select sum(total_amount) from public.orders where status <> 'cancelled'), 0),
    'total_orders', (select count(*) from public.orders),
    'total_products', (select count(*) from public.products),
    'total_customers', (select count(*) from public.profiles where role = 'customer'),
    'low_stock_count', (select count(*) from public.products where is_active and stock_quantity <= 5)
  );
end;
$$;

revoke all on function public.admin_dashboard_summary() from public;
grant execute on function public.admin_dashboard_summary() to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists auth_user_profile_created on auth.users;
create trigger auth_user_profile_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.sync_profile_email()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists auth_user_email_updated on auth.users;
create trigger auth_user_email_updated
  after update of email on auth.users
  for each row execute procedure public.sync_profile_email();

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and (auth.uid() is not null and not public.is_admin()) then
    raise exception 'Only an administrator can change profile roles';
  end if;
  if new.email is distinct from old.email
     and auth.uid() is not null
     and pg_trigger_depth() <= 1
     and not public.is_admin() then
    raise exception 'Update your email through account authentication settings';
  end if;
  return new;
end;
$$;

drop trigger if exists profile_role_protected on public.profiles;
create trigger profile_role_protected
  before update on public.profiles
  for each row execute procedure public.protect_profile_role();

create or replace function public.validate_cart_item_stock()
returns trigger language plpgsql set search_path = public
as $$
declare
  available integer;
  active boolean;
begin
  select stock_quantity, is_active into available, active
  from public.products where id = new.product_id;
  if not found or not active then
    raise exception 'This product is not available';
  end if;
  if new.quantity > available then
    raise exception 'Requested quantity exceeds available stock';
  end if;
  return new;
end;
$$;

drop trigger if exists cart_item_stock_valid on public.cart_items;
create trigger cart_item_stock_valid
  before insert or update of product_id, quantity on public.cart_items
  for each row execute procedure public.validate_cart_item_stock();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
drop trigger if exists categories_updated_at on public.categories;
create trigger categories_updated_at before update on public.categories for each row execute procedure public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute procedure public.set_updated_at();
drop trigger if exists cart_items_updated_at on public.cart_items;
create trigger cart_items_updated_at before update on public.cart_items for each row execute procedure public.set_updated_at();
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders for each row execute procedure public.set_updated_at();
drop trigger if exists coupons_updated_at on public.coupons;
create trigger coupons_updated_at before update on public.coupons for each row execute procedure public.set_updated_at();
drop trigger if exists store_settings_updated_at on public.store_settings;
create trigger store_settings_updated_at before update on public.store_settings for each row execute procedure public.set_updated_at();

create or replace function public.place_order(
  p_shipping_name text,
  p_phone text,
  p_address_line text,
  p_city text,
  p_state text,
  p_postal_code text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  customer_id uuid := auth.uid();
  cart_line record;
  order_id uuid := gen_random_uuid();
  new_order_number text := 'NC-' || upper(substr(replace(order_id::text, '-', ''), 1, 12));
  item_total numeric(12,2) := 0;
  delivery_fee numeric(12,2);
  free_shipping_limit numeric(12,2) := 1999;
  current_stock integer;
  current_active boolean;
begin
  if customer_id is null then
    raise exception 'Sign in before placing an order';
  end if;
  if nullif(trim(p_shipping_name), '') is null
     or nullif(trim(p_phone), '') is null
     or nullif(trim(p_address_line), '') is null
     or nullif(trim(p_city), '') is null
     or nullif(trim(p_state), '') is null
     or nullif(trim(p_postal_code), '') is null then
    raise exception 'Complete all delivery details before placing your order';
  end if;
  if trim(p_phone) !~ '^[0-9+() -]{7,20}$' then
    raise exception 'Enter a valid phone number';
  end if;
  if trim(p_postal_code) !~ '^[0-9]{6}$' then
    raise exception 'Enter a valid six-digit PIN code';
  end if;

  perform 1 from public.profiles where id = customer_id;
  if not found then raise exception 'Customer profile not found'; end if;

  for cart_line in
    select ci.product_id, ci.quantity
    from public.cart_items ci
    where ci.user_id = customer_id
    order by ci.product_id
    for update
  loop
    select p.stock_quantity, p.is_active
      into current_stock, current_active
      from public.products p
      where p.id = cart_line.product_id
      for update;
    if not found or not current_active then
      raise exception 'A product in your cart is no longer available';
    end if;
    if cart_line.quantity > current_stock then
      raise exception 'A product in your cart no longer has enough stock';
    end if;
    select item_total + (p.price * cart_line.quantity)
      into item_total
      from public.products p
      where p.id = cart_line.product_id;
  end loop;

  if item_total <= 0 then raise exception 'Your cart is empty'; end if;
  select free_shipping_threshold into free_shipping_limit
  from public.store_settings where id = 1;
  delivery_fee := case when item_total >= coalesce(free_shipping_limit, 1999) then 0 else 99 end;

  insert into public.orders (
    id, order_number, user_id, status, subtotal, shipping_amount, total_amount,
    payment_method, shipping_name, phone, address_line, city, state, postal_code
  ) values (
    order_id, new_order_number, customer_id, 'processing', item_total, delivery_fee,
    item_total + delivery_fee, 'cash_on_delivery', trim(p_shipping_name),
    trim(p_phone), trim(p_address_line), trim(p_city), trim(p_state), trim(p_postal_code)
  );

  for cart_line in
    select ci.product_id, ci.quantity
    from public.cart_items ci
    where ci.user_id = customer_id
    order by ci.product_id
  loop
    insert into public.order_items (order_id, product_id, product_name, sku, unit_price, quantity)
    select order_id, p.id, p.name, p.sku, p.price, cart_line.quantity
    from public.products p
    where p.id = cart_line.product_id;

    update public.products
    set stock_quantity = stock_quantity - cart_line.quantity,
        sold_count = sold_count + cart_line.quantity
    where id = cart_line.product_id;
  end loop;

  delete from public.cart_items where user_id = customer_id;
  return order_id;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, text) from public;
grant execute on function public.place_order(text, text, text, text, text, text) to authenticated;

create or replace function public.restore_stock_on_order_cancel()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'A cancelled order cannot be reopened';
  end if;
  if new.status = 'cancelled' and old.status <> 'processing' then
    raise exception 'Only an order still processing can be cancelled';
  end if;
  if old.status <> 'cancelled' and new.status = 'cancelled' then
    update public.products p
    set stock_quantity = p.stock_quantity + oi.quantity,
        sold_count = greatest(0, p.sold_count - oi.quantity)
    from public.order_items oi
    where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_restore_stock_on_cancel on public.orders;
create trigger orders_restore_stock_on_cancel
  after update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute procedure public.restore_stock_on_order_cancel();

create or replace function public.cancel_order(p_order_id uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  customer_id uuid := auth.uid();
  cancelled_order_id uuid;
begin
  if customer_id is null then
    raise exception 'Sign in before cancelling an order';
  end if;
  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and user_id = customer_id
    and status = 'processing'
  returning id into cancelled_order_id;
  if cancelled_order_id is null then
    raise exception 'This order can no longer be cancelled';
  end if;
  return cancelled_order_id;
end;
$$;

revoke all on function public.cancel_order(uuid) from public;
grant execute on function public.cancel_order(uuid) to authenticated;

create or replace function public.validate_return_request()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  purchaser_id uuid;
  order_status text;
  purchased_product_id uuid;
  purchased_quantity integer;
begin
  if auth.uid() is null or new.user_id <> auth.uid() then
    raise exception 'Return requests must belong to the signed-in customer';
  end if;
  select o.user_id, o.status, oi.product_id, oi.quantity
    into purchaser_id, order_status, purchased_product_id, purchased_quantity
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where oi.id = new.order_item_id and o.id = new.order_id;
  if not found or purchaser_id <> auth.uid() then
    raise exception 'The purchased item does not belong to this customer';
  end if;
  if order_status <> 'delivered' then
    raise exception 'Only delivered products can be returned';
  end if;
  if purchased_product_id is null or new.product_id is distinct from purchased_product_id then
    raise exception 'The return product does not match the purchased item';
  end if;
  if new.quantity > purchased_quantity then
    raise exception 'Return quantity cannot exceed the purchased quantity';
  end if;
  if new.status <> 'requested' then
    raise exception 'New return requests must use requested status';
  end if;
  return new;
end;
$$;

drop trigger if exists return_request_validated on public.return_requests;
create trigger return_request_validated
  before insert on public.return_requests
  for each row execute procedure public.validate_return_request();

create or replace function public.protect_return_status()
returns trigger language plpgsql set search_path = public
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an administrator can update return status';
  end if;
  if old.status = 'requested' and new.status not in ('approved', 'rejected') then
    raise exception 'A requested return can only be approved or rejected';
  end if;
  if old.status = 'approved' and new.status <> 'refunded' then
    raise exception 'An approved return can only be marked refunded';
  end if;
  if old.status in ('rejected', 'refunded') then
    raise exception 'This return request is already closed';
  end if;
  return new;
end;
$$;

drop trigger if exists return_status_protected on public.return_requests;
create trigger return_status_protected
  before update of status on public.return_requests
  for each row execute procedure public.protect_return_status();

create or replace function public.validate_product_review()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  purchaser_id uuid;
  order_status text;
  purchased_product_id uuid;
begin
  if auth.uid() is null or new.user_id <> auth.uid() then
    raise exception 'Reviews must belong to the signed-in customer';
  end if;
  select o.user_id, o.status, oi.product_id
    into purchaser_id, order_status, purchased_product_id
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where oi.id = new.order_item_id;
  if not found or purchaser_id <> auth.uid() then
    raise exception 'A verified purchase is required to review this product';
  end if;
  if order_status = 'cancelled' then
    raise exception 'Cancelled orders cannot be reviewed';
  end if;
  if purchased_product_id is null or new.product_id is distinct from purchased_product_id then
    raise exception 'The review product does not match the purchased item';
  end if;
  return new;
end;
$$;

drop trigger if exists product_review_purchase_validated on public.product_reviews;
create trigger product_review_purchase_validated
  before insert on public.product_reviews
  for each row execute procedure public.validate_product_review();

create or replace function public.refresh_product_review_rating()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.products p
  set rating = coalesce((select round(avg(r.rating)::numeric, 1) from public.product_reviews r where r.product_id = new.product_id), 0),
      review_count = (select count(*) from public.product_reviews r where r.product_id = new.product_id)
  where p.id = new.product_id;
  return new;
end;
$$;

drop trigger if exists product_review_rating_refreshed on public.product_reviews;
create trigger product_review_rating_refreshed
  after insert on public.product_reviews
  for each row execute procedure public.refresh_product_review_rating();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.store_settings enable row level security;
alter table public.return_requests enable row level security;
alter table public.product_reviews enable row level security;

drop policy if exists "Profiles: read own or admin" on public.profiles;
create policy "Profiles: read own or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Profiles: update own or admin" on public.profiles;
create policy "Profiles: update own or admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Categories: public reads active" on public.categories;
create policy "Categories: public reads active" on public.categories for select to anon, authenticated
  using (is_active or (select public.is_admin()));
drop policy if exists "Categories: admin manages" on public.categories;
create policy "Categories: admin manages" on public.categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Products: public reads active" on public.products;
create policy "Products: public reads active" on public.products for select to anon, authenticated
  using (is_active or (select public.is_admin()));
drop policy if exists "Products: admin manages" on public.products;
create policy "Products: admin manages" on public.products for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Cart: owner reads" on public.cart_items;
create policy "Cart: owner reads" on public.cart_items for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Cart: owner adds" on public.cart_items;
create policy "Cart: owner adds" on public.cart_items for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "Cart: owner updates" on public.cart_items;
create policy "Cart: owner updates" on public.cart_items for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Cart: owner deletes" on public.cart_items;
create policy "Cart: owner deletes" on public.cart_items for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Wishlist: owner reads" on public.wishlist_items;
create policy "Wishlist: owner reads" on public.wishlist_items for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Wishlist: owner adds" on public.wishlist_items;
create policy "Wishlist: owner adds" on public.wishlist_items for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "Wishlist: owner deletes" on public.wishlist_items;
create policy "Wishlist: owner deletes" on public.wishlist_items for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Orders: owner or admin reads" on public.orders;
create policy "Orders: owner or admin reads" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Orders: admin updates" on public.orders;
create policy "Orders: admin updates" on public.orders for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Order items: owner or admin reads" on public.order_items;
create policy "Order items: owner or admin reads" on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and (o.user_id = (select auth.uid()) or (select public.is_admin()))
  ));

drop policy if exists "Returns: owner or admin reads" on public.return_requests;
create policy "Returns: owner or admin reads" on public.return_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Returns: owner creates request" on public.return_requests;
create policy "Returns: owner creates request" on public.return_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'requested');
drop policy if exists "Returns: admin updates" on public.return_requests;
create policy "Returns: admin updates" on public.return_requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Reviews: public reads" on public.product_reviews;
drop policy if exists "Reviews: owner or admin reads" on public.product_reviews;
create policy "Reviews: owner or admin reads" on public.product_reviews for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Reviews: verified customers create" on public.product_reviews;
create policy "Reviews: verified customers create" on public.product_reviews for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Coupons: admin manages" on public.coupons;
create policy "Coupons: admin manages" on public.coupons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Store settings: public reads" on public.store_settings;
create policy "Store settings: public reads" on public.store_settings for select to anon, authenticated
  using (true);
drop policy if exists "Store settings: admin updates" on public.store_settings;
create policy "Store settings: admin updates" on public.store_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Store settings: admin inserts" on public.store_settings;
create policy "Store settings: admin inserts" on public.store_settings for insert to authenticated
  with check ((select public.is_admin()));

insert into public.categories (name, slug, description, sort_order) values
  ('Electronics', 'electronics', 'Smart tech and everyday essentials, thoughtfully selected.', 1),
  ('Fashion', 'fashion', 'Easy-to-wear pieces and accessories for every day.', 2),
  ('Home & Kitchen', 'home-kitchen', 'Little upgrades for the spaces you call home.', 3),
  ('Beauty & Personal Care', 'beauty-personal-care', 'Daily care essentials and feel-good routines.', 4),
  ('Books & Stationery', 'books-stationery', 'Ideas, notes and tools for curious minds.', 5),
  ('Sports & Fitness', 'sports-fitness', 'Gear to get moving, your way.', 6),
  ('Toys & Games', 'toys-games', 'Playful picks for all kinds of fun.', 7)
on conflict (slug) do update set name = excluded.name, description = excluded.description, sort_order = excluded.sort_order;

insert into public.products (category_id, name, sku, description, price, stock_quantity, image_url, is_featured, rating, review_count)
select c.id, p.name, p.sku, p.description, p.price, p.stock, p.image, p.featured, p.rating, p.reviews
from (values
  ('electronics','Studio Wireless Headphones','NC-ELE-001','Comfortable wireless headphones with rich, balanced sound for work and play.',3999,28,'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=85',true,4.8,124),
  ('electronics','Everyday Smartwatch','NC-ELE-002','A clean, comfortable smartwatch for daily movement, reminders and routines.',5299,16,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=85',false,4.5,83),
  ('fashion','Weekend Carryall Tote','NC-FAS-001','A roomy, versatile canvas tote designed for errands, commutes and weekends.',1499,42,'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=85',true,4.7,66),
  ('fashion','Everyday Classic Sneakers','NC-FAS-002','Comfort-first low-top sneakers with a timeless silhouette and flexible sole.',2799,21,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=85',false,4.6,92),
  ('home-kitchen','Soft Glow Table Lamp','NC-HOM-001','A warm, gentle glow and sculptural shape for a softer evening at home.',2299,12,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=85',true,4.7,49),
  ('home-kitchen','Ceramic Pour-Over Set','NC-HOM-002','A thoughtfully made ceramic dripper set for a slower, better morning coffee.',1899,19,'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=85',false,4.4,38),
  ('beauty-personal-care','Daily Hydration Skincare Set','NC-BEA-001','A simple three-step hydration routine for soft, comfortable-feeling skin.',1799,35,'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=85',true,4.8,105),
  ('beauty-personal-care','Botanical Hair Care Duo','NC-BEA-002','A gentle shampoo and conditioner duo made for an easy everyday routine.',1199,24,'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=85',false,4.3,44),
  ('books-stationery','The Art of Slow Living','NC-BOO-001','A beautifully illustrated guide to finding more intention in everyday moments.',699,31,'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=85',false,4.7,53),
  ('books-stationery','Linen Cover Daily Journal','NC-BOO-002','A lay-flat, 160-page journal with smooth paper for plans, thoughts and sketches.',549,57,'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=85',true,4.6,71),
  ('sports-fitness','Everyday Yoga Mat','NC-SPR-001','A grippy, supportive mat for stretching, yoga and quick movement breaks.',1599,18,'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?auto=format&fit=crop&w=800&q=85',true,4.5,61),
  ('sports-fitness','Insulated Active Bottle','NC-SPR-002','A double-wall stainless bottle to keep your favorite drink close all day.',899,46,'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=85',false,4.4,57),
  ('toys-games','Woodland Building Blocks','NC-TOY-001','Colorful wooden blocks for open-ended building, sorting and imaginative play.',1299,22,'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=800&q=85',true,4.8,88),
  ('toys-games','Pocket Strategy Board Game','NC-TOY-002','A quick-to-learn, travel-friendly strategy game for friends and family.',999,15,'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=800&q=85',false,4.6,34),
  ('electronics','Everyday 5G Smartphone','NC-ELE-003','A bright, responsive smartphone with a crisp display and reliable all-day battery.',18999,14,'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=85',true,4.5,72),
  ('electronics','Lightweight Everyday Laptop','NC-ELE-004','A portable laptop for focused work, study sessions and everyday browsing.',45999,8,'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=85',false,4.6,41),
  ('electronics','Portable Bluetooth Speaker','NC-ELE-005','Compact wireless sound with an easy-carry design for home and weekends away.',2499,25,'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=85',false,4.4,36),
  ('electronics','Compact Mirrorless Camera','NC-ELE-006','A lightweight camera for capturing everyday moments with creative control.',32999,6,'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=85',false,4.7,28),
  ('fashion','Relaxed Cotton Oxford Shirt','NC-FAS-003','An easy, breathable cotton shirt with a relaxed fit for workdays and weekends.',1699,20,'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=85',false,4.5,43),
  ('fashion','Soft Knit Everyday Cardigan','NC-FAS-004','A light, layer-friendly knit that adds an easy extra layer through the seasons.',2199,17,'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=85',true,4.6,39),
  ('fashion','Minimal Everyday Wallet','NC-FAS-005','A slim, organized wallet with a clean profile for pockets and small bags.',899,33,'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=85',false,4.3,25),
  ('home-kitchen','Woven Storage Basket','NC-HOM-003','A sturdy woven basket for keeping everyday essentials tidy and within reach.',799,29,'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=85',false,4.5,31),
  ('home-kitchen','Everyday Ceramic Fry Pan','NC-HOM-004','A versatile non-stick ceramic pan for simple meals and easy cleanup.',1499,13,'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=85',true,4.4,27),
  ('home-kitchen','Compact Electric Kettle','NC-HOM-005','A quick-boil stainless kettle for tea, coffee and calmer mornings.',1999,10,'https://images.unsplash.com/photo-1608354580875-30bd4168b351?auto=format&fit=crop&w=800&q=85',false,4.6,32),
  ('beauty-personal-care','Gentle Daily Face Serum','NC-BEA-003','A lightweight daily serum formulated to support a comfortable, hydrated feel.',999,26,'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=800&q=85',true,4.6,59),
  ('beauty-personal-care','Rechargeable Personal Grooming Kit','NC-BEA-004','A compact grooming kit with everyday attachments and a handy travel pouch.',1599,11,'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=800&q=85',false,4.3,22),
  ('books-stationery','Smooth-Write Pen Set','NC-BOO-003','A set of five dependable fine-tip pens for notes, plans and quick sketches.',299,64,'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=85',false,4.5,47),
  ('books-stationery','Desktop Study Organizer','NC-BOO-004','A compact organizer to keep pens, notes and study essentials in one place.',649,20,'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=800&q=85',false,4.2,19),
  ('sports-fitness','Stretch & Strength Band Set','NC-SPR-003','Three resistance levels for warmups, mobility and simple strength sessions.',699,37,'https://images.unsplash.com/photo-1598289431512-b97b0917affc?auto=format&fit=crop&w=800&q=85',true,4.5,48),
  ('sports-fitness','Compact Cast-Iron Kettlebell','NC-SPR-004','A durable, easy-grip kettlebell for straightforward strength training at home.',2199,9,'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85',false,4.6,29),
  ('toys-games','Curious Minds Wooden Puzzle','NC-TOY-003','A colorful shape-matching puzzle for playful problem solving and early learning.',799,30,'https://images.unsplash.com/photo-1560961911-ba7ef651a2b1?auto=format&fit=crop&w=800&q=85',false,4.7,56),
  ('toys-games','Wireless Play Controller','NC-TOY-004','A comfortable wireless controller for compatible gaming setups and casual play.',2499,12,'https://images.unsplash.com/photo-1592840496694-26d035b52b48?auto=format&fit=crop&w=800&q=85',false,4.4,33)
) as p(category_slug,name,sku,description,price,stock,image,featured,rating,reviews)
join public.categories c on c.slug = p.category_slug
on conflict (sku) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true;

drop policy if exists "Product images: public reads" on storage.objects;
create policy "Product images: public reads" on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');
drop policy if exists "Product images: admins upload" on storage.objects;
create policy "Product images: admins upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Product images: admins update" on storage.objects;
create policy "Product images: admins update" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Product images: admins delete" on storage.objects;
create policy "Product images: admins delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant select, insert, update, delete on public.categories, public.products to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, address_line, city, state, postal_code) on public.profiles to authenticated;
grant select, insert, update, delete on public.cart_items, public.wishlist_items to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
revoke all on public.return_requests from anon, authenticated;
grant select, insert, update on public.return_requests to authenticated;
revoke all on public.product_reviews from anon, authenticated;
grant select, insert on public.product_reviews to authenticated;
grant insert on public.product_reviews to authenticated;
revoke all on public.product_reviews_public from anon, authenticated;
grant select on public.product_reviews_public to anon, authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
grant select on public.store_settings to anon, authenticated;
grant insert, update on public.store_settings to authenticated;
