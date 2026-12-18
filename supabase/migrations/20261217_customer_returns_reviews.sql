-- Customer order cancellation, return requests, and verified product reviews.
-- Safe to re-run after the original NexaCart schema has been installed.
begin;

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

create index if not exists return_requests_user_created_idx on public.return_requests(user_id, created_at desc);
create index if not exists return_requests_status_idx on public.return_requests(status, created_at desc);
create index if not exists product_reviews_product_created_idx on public.product_reviews(product_id, created_at desc);
create index if not exists product_reviews_user_idx on public.product_reviews(user_id);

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

alter table public.return_requests enable row level security;
alter table public.product_reviews enable row level security;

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

grant usage on schema public to anon, authenticated;
revoke all on public.return_requests from anon, authenticated;
grant select, insert, update on public.return_requests to authenticated;
revoke all on public.product_reviews from anon, authenticated;
grant select, insert on public.product_reviews to authenticated;
revoke all on public.product_reviews_public from anon, authenticated;
grant select on public.product_reviews_public to anon, authenticated;

commit;
