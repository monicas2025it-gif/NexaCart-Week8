# NexaCart

NexaCart is a responsive, full-stack multi-category storefront built with React, Vite, React Router and Supabase. Product, category, cart, wishlist, profile, order and inventory data is loaded from Supabase; the sample catalog lives in `supabase/schema.sql`, not in a frontend mock catalog.

## What is included

- Customer registration with email verification, email/password login, resend verification, password recovery, persistent Supabase sessions, protected pages and editable profiles.
- Database-driven categories, product search, category/price filters, sorting, product detail pages and related products.
- Supabase-backed cart and wishlist, stock-aware quantities, COD checkout, order tracking and customer-only order access.
- Customer cancellation for processing orders, return requests for delivered order items, and verified-purchase product reviews with database-maintained ratings.
- Admin-only dashboard at `/admin`, sales and revenue overview, product/category CRUD, image upload to Supabase Storage, order status management, customer details, inventory updates, coupon management and store settings.
- Returns management for admins, plus SQL RLS policies that limit return records and review purchase data to their owners. Public reviews expose only rating/comment fields.
- SQL schema with constraints, indexes, RLS policies, sample products, profile creation, role protection, an admin-only summary RPC and transactional RPCs for checkout and cancellation.

## Requirements

- Node.js 20.19+ or 22.12+ (Vite 6 requirement), with npm.
- A Supabase project.

## Install and run

From this project folder in PowerShell:

```powershell
npm install
Copy-Item .env.example .env
```

Set the project URL and **anon/publishable key** in `.env`:

```dotenv
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

Then start the local server:

```powershell
npm run dev
```

Open the localhost URL printed by Vite. Restart the dev server after changing `.env`. Do not put a Supabase service-role key in the frontend or commit `.env`.

## Supabase setup

1. Open your existing Supabase project and go to **SQL Editor**.
2. For a new database, run the complete [`supabase/schema.sql`](./supabase/schema.sql). It creates the relational tables, indexes, triggers, RLS policies, public product-image bucket and sample catalog.
   For an existing NexaCart database where the base schema has already been run, execute [`supabase/migrations/20261217_customer_returns_reviews.sql`](./supabase/migrations/20261217_customer_returns_reviews.sql) in the SQL Editor to add customer cancellation, returns and verified reviews.
3. In **Authentication → Sign In / Providers → Email**, enable Email and keep **Confirm email** enabled.
4. In **Authentication → URL Configuration**, set **Site URL** to `https://nexacart-eta.vercel.app`. Add these allowed redirect URLs:
   - `https://nexacart-eta.vercel.app/auth/callback`
   - `https://nexacart-eta.vercel.app/reset-password`
   - `http://localhost:5173/auth/callback`
   - `http://localhost:5173/reset-password`
5. Copy the Project URL and anon/publishable key from **Project Settings → API**. Put them in local `.env` using the names shown in `.env.example`.
6. In Vercel, open the NexaCart project’s **Settings → Environment Variables** and make sure these are set for Production (and Preview/Development if you use them):
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon/publishable key
   Redeploy after changing Vercel environment variables. Never add a service-role key to Vercel frontend variables.
7. Supabase’s default email sender may be rate-limited and is intended for testing. For Resend SMTP, first verify a sending domain in Resend and create an API key. In Supabase **Authentication → SMTP Settings**, enable custom SMTP and enter:
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: your Resend API key
   - Sender email: an address on your verified Resend domain
   - Sender name: `NexaCart`
   
   Keep the Resend API key only in Supabase SMTP settings; never put it in `.env`, Vercel frontend variables, or browser code. A custom SMTP server is not configured by this project.
8. If signup shows an email sending or rate-limit error, do not keep submitting the registration form. Check the inbox and spam folder for an earlier confirmation link, check **Authentication → Users** to see whether the account was created, then correct SMTP or wait for the limit to reset before using **Resend verification email**.
9. Register a customer from the website. Supabase should request a verification email, and the database creates their `profiles` row automatically. A successful response does not prove inbox delivery; check Resend’s email logs if no message arrives.
10. To appoint an administrator, use the Supabase SQL Editor (replace the email):

   ```sql
   update public.profiles p
   set role = 'admin'
   from auth.users u
   where p.id = u.id and u.email = 'admin@example.com';
   ```

   Admin assignment is intentionally not exposed in the customer UI. Sign out and sign back in to refresh the role in the active session. `/admin` is outside the customer storefront layout and checks this profile role before rendering.
7. Verify Storage has the public `product-images` bucket created by the schema. Admin-only Storage policies protect uploads, replacement and deletion.

If Supabase is not configured, NexaCart displays a setup notice and database-backed features remain unavailable; it does not pretend that data or authentication is working.

## Important database behavior

- Customers can only read and change their own profile, cart and wishlist; order reads are restricted to their own user ID.
- Admin operations require the protected `profiles.role = 'admin'` database role. A trigger blocks a customer from changing their own role.
- Product and category write access, inventory changes and image uploads are administrator-only.
- Order creation is performed by `place_order`, not direct browser inserts. It validates the signed-in customer and delivery fields, locks cart/product rows, verifies stock, snapshots item details, updates stock/sold counts, writes the order and clears the cart as a single transaction.
- An administrator can cancel an order while it is still processing; a database trigger restores reserved stock exactly once, and cancelled orders cannot be reopened.
- Customers can cancel only their own processing orders through the `cancel_order` RPC; the same stock-restoration trigger runs on cancellation.
- A return request is tied to one purchased order item, validated against a delivered order, and can be created only once for that line. Admin status changes follow requested → approved/rejected and approved → refunded.
- A product review must match one of the signed-in customer's non-cancelled purchased order items. A unique order-item constraint prevents repeat reviews for a purchase; ratings and counts are recalculated in the database.
- Payment is Cash on Delivery only. This project does not simulate or claim an online payment transaction.

## Test and verify

Build the production bundle:

```powershell
npm run build
```

With Supabase configured:

1. Register a customer and verify session persistence after refreshing.
2. Browse seeded categories/products; try name search, category, price and sort filters.
3. Add a product to wishlist and cart, refresh, then change quantities and remove items.
4. Complete checkout with a valid six-digit PIN and confirm the order appears in **My orders** with stock reduced in Supabase.
5. Cancel a processing order and verify its status changes to cancelled and reserved stock is restored; shipped and delivered orders must not offer cancellation.
6. Mark an order delivered, submit a return request, and verify an admin can approve/reject it and mark an approved return refunded.
7. Submit a review for a product in a non-cancelled purchase, then try submitting another review for the same order item; the database must reject the duplicate.
8. Register or promote a separate admin account, then verify the admin dashboard and product/category/inventory/order/customer/returns screens.
9. Confirm a customer is redirected away from `/admin`, while the admin can access sales, offers and store settings. Attempt to access another customer's order, return or private review row as a customer; RLS should deny access.

There is no automated test suite yet. The build check validates the production frontend bundle; the Supabase setup and the flows above require a configured project to verify end-to-end.

## Deploy

1. Push the project to a GitHub repository.
2. Import it into Vercel, Netlify or another static Vite host. Set the build command to `npm run build` and output directory to `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as deployment environment variables, then redeploy.
4. Configure the host's SPA fallback so client-side routes return `index.html`.
5. Add the deployed domain and the `/auth/callback` and `/reset-password` routes to Supabase Authentication's allowed redirect URLs. Keep the Supabase service-role key server-side only; this client app does not need it.
6. Smoke-test sign-up, email verification, login, password reset, product browsing, checkout and administrator access on the deployed URL.

## GitHub submission

Before submitting, ensure `.env` and `node_modules` are not staged. Commit the source, `supabase/schema.sql`, `.env.example` and this README. Include the deployed URL and setup notes in the repository description or assignment submission; never publish project secrets.
