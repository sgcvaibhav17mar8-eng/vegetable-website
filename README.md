# FRUVEGO website

This is the existing vanilla HTML/CSS/JavaScript website, built with Vite for
local development and Vercel deployment. Retail and wholesale catalog data is
read from Supabase. Priced wholesale orders are validated by PostgreSQL; items
without configured prices can still be sent as email price requests.

## Local setup

1. Use Node.js 22.12+ and run `npm install`.
2. Copy `.env.example` to `.env.local`, then set the Supabase project URL and
   publishable key. `.env.local` is ignored by git.
3. Run `npm run dev` and open the URL Vite prints.
4. Run `npm test` for focused unit tests and `npm run build` for the production
   build.

For Vercel, use the Vite preset (or set Build Command to `npm run build` and
Output Directory to `dist`). Add `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Vercel project's Environment
Variables for every deployment environment, then redeploy.

The browser uses only the Supabase publishable key. Never put a secret key or
service-role key in `.env.local`, Vercel client-side variables, or frontend code.

## Supabase schema and access

The wholesale page reads `wholesale_fruit_categories`, `wholesale_fruits`,
`wholesale_vegetable_categories`, `wholesale_vegetables`,
`seasonal_produce_categories`, `seasonal_produce`, and
`seasonal_produce_months`. The checked schema uses `category_name` in category
tables; `fruit_name` / `vegetable_name` in their respective product tables;
`product_name` for seasonal products; and `product_id` plus `month_number` for
seasonal month links. Product tables expose `variety`, `origin`,
`wholesale_price`, `minimum_quantity`, `unit`, `image_url`, `is_available`, and
`category_id`.

The live database contains 72 wholesale fruits, 110 vegetables, and 27 seasonal
products. RLS had been enabled without any policies, so the public API returned
empty arrays. The catalog policies and Realtime publication changes in
`Backend/catalog-rls.sql` have been applied. No catalog rows were changed or
deleted. Public users can read storefront columns; catalog writes require an
authenticated session with a trusted `app_metadata.role = 'admin'`.

The generic retail `products` and `product_prices` tables exist but contain no
rows. The homepage now reads these tables dynamically instead of displaying
hardcoded product prices. The existing retail tables have public-read and
trusted-admin write RLS policies; no product records were added. The
`Backend/orders-storage.sql` migration has been applied: it created
`wholesale_orders`, `wholesale_order_items`, an authenticated server-validated
order RPC, and the `product-images` storage bucket with RLS. No sample products
or orders were added.

There are no rows in `seasonal_produce_months`, so seasonal products are
correctly excluded by month filtering. `Backend/seasonal-months-template.sql`
lists the products needing verified harvest-month mappings. Use only a
confirmed local harvest calendar; the admin dashboard can edit those month
links. All 72 fruit and 110 vegetable rows have null wholesale prices and image
URLs; 26 of 27 seasonal rows have null prices and all have null image URLs.
The admin dashboard at `/admin` supports catalog CRUD, price/availability
changes, image uploads and seasonal months. Assign its administrator role only
to a trusted Supabase Auth user by setting `app_metadata.role` to `admin` in
Supabase Auth. The account page at `/account` supports customer auth and order
history; wholesale checkout uses an authenticated RPC that recalculates totals
and checks current prices, availability and minimum quantities in PostgreSQL.

The project is static Vite (not Next.js). Vercel uses `vercel.json`, with
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` supplied
in Development, Preview and Production. Do not configure a service-role key in
the frontend.
