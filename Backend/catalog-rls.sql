-- Review existing grants and policies before running. This narrows these seven
-- catalog tables to the public columns used by the storefront and admin-only
-- writes. It does not change or delete table data.
DO $$
DECLARE
  catalog_table record;
BEGIN
  FOR catalog_table IN
    SELECT * FROM (VALUES
      ('wholesale_fruit_categories', 'id, category_name'),
      ('wholesale_fruits', 'id, fruit_name, variety, origin, wholesale_price, minimum_quantity, unit, image_url, is_available, category_id'),
      ('wholesale_vegetable_categories', 'id, category_name'),
      ('wholesale_vegetables', 'id, vegetable_name, variety, origin, wholesale_price, minimum_quantity, unit, image_url, is_available, category_id'),
      ('seasonal_produce_categories', 'id, category_name'),
      ('seasonal_produce', 'id, sku, product_name, product_type, variety, origin, wholesale_price, minimum_quantity, unit, image_url, is_available, category_id'),
      ('seasonal_produce_months', 'product_id, month_number')
    ) AS catalog(table_name, public_columns)
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', catalog_table.table_name);
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon, authenticated, PUBLIC',
      catalog_table.table_name
    );
    EXECUTE format(
      'GRANT SELECT (%s) ON TABLE public.%I TO anon, authenticated',
      catalog_table.public_columns,
      catalog_table.table_name
    );
    EXECUTE format(
      'GRANT INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated',
      catalog_table.table_name
    );

    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = catalog_table.table_name
        AND policyname = 'fruvego_public_catalog_read'
    ) THEN
      EXECUTE format(
        'CREATE POLICY fruvego_public_catalog_read ON public.%I FOR SELECT TO anon, authenticated USING (true)',
        catalog_table.table_name
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = catalog_table.table_name
        AND policyname = 'fruvego_admin_catalog_manage'
    ) THEN
      EXECUTE format(
        'CREATE POLICY fruvego_admin_catalog_manage ON public.%I FOR ALL TO authenticated USING ((auth.jwt() -> ''app_metadata'' ->> ''role'') = ''admin'') WITH CHECK ((auth.jwt() -> ''app_metadata'' ->> ''role'') = ''admin'')',
        catalog_table.table_name
      );
    END IF;
  END LOOP;
END
$$;

-- The existing retail tables are empty, but public RLS policies are required
-- before the homepage can list products added later.
DO $$
DECLARE
  catalog_table record;
BEGIN
  FOR catalog_table IN
    SELECT * FROM (VALUES
      ('categories', 'id, name'),
      ('products', 'id, category_id, name, description, unit, image_url, is_available'),
      ('product_prices', 'id, product_id, wholesale_price, retail_price')
    ) AS catalog(table_name, public_columns)
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', catalog_table.table_name);
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon, authenticated, PUBLIC', catalog_table.table_name);
    EXECUTE format('GRANT SELECT (%s) ON TABLE public.%I TO anon, authenticated', catalog_table.public_columns, catalog_table.table_name);
    EXECUTE format('GRANT INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', catalog_table.table_name);

    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = catalog_table.table_name
        AND policyname IN ('fruvego_public_retail_read', 'fruvego_public_catalog_read')
    ) THEN
      EXECUTE format(
        'CREATE POLICY fruvego_public_retail_read ON public.%I FOR SELECT TO anon, authenticated USING (true)',
        catalog_table.table_name
      );
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = catalog_table.table_name
        AND policyname IN ('fruvego_admin_retail_manage', 'fruvego_admin_catalog_manage')
    ) THEN
      EXECUTE format(
        'CREATE POLICY fruvego_admin_retail_manage ON public.%I FOR ALL TO authenticated USING ((auth.jwt() -> ''app_metadata'' ->> ''role'') = ''admin'') WITH CHECK ((auth.jwt() -> ''app_metadata'' ->> ''role'') = ''admin'')',
        catalog_table.table_name
      );
    END IF;
  END LOOP;
END
$$;

DO $$
DECLARE
  catalog_table text;
BEGIN
  FOREACH catalog_table IN ARRAY ARRAY[
    'wholesale_fruit_categories',
    'wholesale_fruits',
    'wholesale_vegetable_categories',
    'wholesale_vegetables',
    'seasonal_produce_categories',
    'seasonal_produce',
    'seasonal_produce_months',
    'categories',
    'products',
    'product_prices'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = catalog_table
    ) THEN
      EXECUTE format(
        'ALTER PUBLICATION supabase_realtime ADD TABLE public.%I',
        catalog_table
      );
    END IF;
  END LOOP;
END
$$;
