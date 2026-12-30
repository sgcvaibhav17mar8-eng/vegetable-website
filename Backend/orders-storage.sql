-- Adds customer orders and the product-images bucket without changing catalog
-- rows. Apply after catalog-rls.sql has been reviewed and executed.

CREATE TABLE IF NOT EXISTS public.wholesale_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_email text NOT NULL,
  delivery_name text NOT NULL,
  delivery_phone text NOT NULL,
  delivery_address text NOT NULL,
  total numeric(12, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wholesale_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.wholesale_orders(id) ON DELETE CASCADE,
  product_kind text NOT NULL CHECK (product_kind IN ('fruit', 'vegetable', 'seasonal')),
  product_id bigint NOT NULL,
  product_name text NOT NULL,
  quantity numeric(12, 3) NOT NULL CHECK (quantity > 0),
  unit text NOT NULL,
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  line_total numeric(12, 2) NOT NULL CHECK (line_total >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wholesale_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wholesale_order_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.wholesale_orders FROM anon, authenticated, PUBLIC;
REVOKE ALL ON TABLE public.wholesale_order_items FROM anon, authenticated, PUBLIC;
GRANT SELECT, UPDATE ON TABLE public.wholesale_orders TO authenticated;
GRANT SELECT ON TABLE public.wholesale_order_items TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'wholesale_orders'
      AND policyname = 'customers_read_own_orders'
  ) THEN
    CREATE POLICY customers_read_own_orders ON public.wholesale_orders
      FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'wholesale_orders'
      AND policyname = 'admins_manage_orders'
  ) THEN
    CREATE POLICY admins_manage_orders ON public.wholesale_orders
      FOR ALL TO authenticated
      USING ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin')
      WITH CHECK ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'wholesale_order_items'
      AND policyname = 'customers_read_own_order_items'
  ) THEN
    CREATE POLICY customers_read_own_order_items ON public.wholesale_order_items
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.wholesale_orders AS orders
        WHERE orders.id = order_id AND orders.user_id = (SELECT auth.uid())
      ));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'wholesale_order_items'
      AND policyname = 'admins_manage_order_items'
  ) THEN
    CREATE POLICY admins_manage_order_items ON public.wholesale_order_items
      FOR ALL TO authenticated
      USING ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin')
      WITH CHECK ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.place_wholesale_order(
  p_items jsonb,
  p_delivery_name text,
  p_delivery_phone text,
  p_delivery_address text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  customer_id uuid := auth.uid();
  customer_email_value text;
  new_order_id uuid;
  item jsonb;
  product_kind_value text;
  product_id_value bigint;
  quantity_value numeric;
  product_name_value text;
  unit_value text;
  price_value numeric;
  minimum_value numeric;
  available_value boolean;
  total_value numeric(12, 2) := 0;
  line_total_value numeric(12, 2);
BEGIN
  IF customer_id IS NULL THEN
    RAISE EXCEPTION 'Sign in before placing an order.';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) IS DISTINCT FROM 'array'
      OR jsonb_array_length(p_items) < 1
      OR jsonb_array_length(p_items) > 40 THEN
    RAISE EXCEPTION 'An order must contain between 1 and 40 products.';
  END IF;
  IF length(btrim(coalesce(p_delivery_name, ''))) < 2
      OR length(btrim(coalesce(p_delivery_phone, ''))) < 5
      OR length(btrim(coalesce(p_delivery_address, ''))) < 8 THEN
    RAISE EXCEPTION 'Enter a contact name, delivery phone, and complete address.';
  END IF;

  SELECT email INTO customer_email_value FROM auth.users WHERE id = customer_id;
  INSERT INTO public.wholesale_orders (
    user_id, customer_email, delivery_name, delivery_phone, delivery_address
  ) VALUES (
    customer_id, coalesce(customer_email_value, ''),
    btrim(p_delivery_name), btrim(p_delivery_phone), btrim(p_delivery_address)
  ) RETURNING id INTO new_order_id;

  FOR item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    product_kind_value := item ->> 'kind';
    product_id_value := (item ->> 'productId')::bigint;
    quantity_value := (item ->> 'quantity')::numeric;
    IF quantity_value <= 0 OR quantity_value > 100000 THEN
      RAISE EXCEPTION 'Product quantity is outside the permitted range.';
    END IF;

    IF product_kind_value = 'fruit' THEN
      SELECT fruit_name, unit, wholesale_price, minimum_quantity, is_available
        INTO product_name_value, unit_value, price_value, minimum_value, available_value
        FROM public.wholesale_fruits WHERE id = product_id_value FOR SHARE;
    ELSIF product_kind_value = 'vegetable' THEN
      SELECT vegetable_name, unit, wholesale_price, minimum_quantity, is_available
        INTO product_name_value, unit_value, price_value, minimum_value, available_value
        FROM public.wholesale_vegetables WHERE id = product_id_value FOR SHARE;
    ELSIF product_kind_value = 'seasonal' THEN
      SELECT product_name, unit, wholesale_price, minimum_quantity, is_available
        INTO product_name_value, unit_value, price_value, minimum_value, available_value
        FROM public.seasonal_produce WHERE id = product_id_value FOR SHARE;
    ELSE
      RAISE EXCEPTION 'Unknown product kind.';
    END IF;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A selected product no longer exists.';
    END IF;
    IF available_value IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'A selected product is out of stock.';
    END IF;
    IF price_value IS NULL OR price_value < 0 THEN
      RAISE EXCEPTION 'A selected product has no valid wholesale price yet.';
    END IF;
    IF quantity_value < coalesce(minimum_value, 1) THEN
      RAISE EXCEPTION 'A selected product quantity is below its minimum order.';
    END IF;

    line_total_value := round(price_value * quantity_value, 2);
    total_value := total_value + line_total_value;
    INSERT INTO public.wholesale_order_items (
      order_id, product_kind, product_id, product_name, quantity, unit, unit_price, line_total
    ) VALUES (
      new_order_id, product_kind_value, product_id_value, product_name_value,
      quantity_value, coalesce(unit_value, 'KG'), price_value, line_total_value
    );
  END LOOP;

  UPDATE public.wholesale_orders
    SET total = total_value, updated_at = now()
    WHERE id = new_order_id;
  RETURN new_order_id;
END
$$;

REVOKE ALL ON FUNCTION public.place_wholesale_order(jsonb, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_wholesale_order(jsonb, text, text, text) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  8388608,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'public_read_product_images'
  ) THEN
    CREATE POLICY public_read_product_images ON storage.objects
      FOR SELECT TO public USING (bucket_id = 'product-images');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'admins_manage_product_images'
  ) THEN
    CREATE POLICY admins_manage_product_images ON storage.objects
      FOR ALL TO authenticated
      USING (
        bucket_id = 'product-images'
        AND (SELECT auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
      )
      WITH CHECK (
        bucket_id = 'product-images'
        AND (SELECT auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
      );
  END IF;
END
$$;
