-- No seasonal_produce_months rows exist yet. Do not assign months based on
-- assumptions: first confirm the harvest months for each specific product.
-- This report shows each current seasonal category/type and the products that
-- still need verified availability records.
SELECT
  p.id,
  p.product_name,
  p.product_type,
  c.category_name,
  p.origin,
  p.variety,
  array_agg(DISTINCT m.month_number ORDER BY m.month_number)
    FILTER (WHERE m.month_number IS NOT NULL) AS configured_months
FROM public.seasonal_produce AS p
JOIN public.seasonal_produce_categories AS c ON c.id = p.category_id
LEFT JOIN public.seasonal_produce_months AS m ON m.product_id = p.id
GROUP BY p.id, p.product_name, p.product_type, c.category_name, p.origin, p.variety
ORDER BY c.category_name, p.product_name;

-- After verifying the relevant harvest calendar, add month links by looking up
-- products by name instead of assuming category or product IDs. Replace the
-- sample product name and month numbers with confirmed values only:
--
-- INSERT INTO public.seasonal_produce_months (product_id, month_number)
-- SELECT p.id, verified.month_number
-- FROM public.seasonal_produce AS p
-- CROSS JOIN (VALUES
--   ('EXACT PRODUCT NAME', 1),
--   ('EXACT PRODUCT NAME', 2)
-- ) AS verified(product_name, month_number)
-- WHERE p.product_name = verified.product_name
--   AND verified.month_number BETWEEN 1 AND 12
--   AND NOT EXISTS (
--     SELECT 1
--     FROM public.seasonal_produce_months AS existing
--     WHERE existing.product_id = p.id
--       AND existing.month_number = verified.month_number
--   );
