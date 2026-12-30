import test from "node:test";
import assert from "node:assert/strict";
import { fetchWholesaleCatalog } from "../src/catalog-data.js";
import { fetchRetailCatalog } from "../src/retail-data.js";
import { supabase } from "../src/supabase.js";

test("Supabase connection fetches the wholesale catalogue", async () => {
  const products = await fetchWholesaleCatalog();
  assert.ok(Array.isArray(products));
  assert.ok(products.length > 0, "No products are visible; check catalog rows and RLS policies.");
  assert.ok(products.every((product) =>
    typeof product.name === "string" &&
    typeof product.kind === "string" &&
    typeof product.isAvailable === "boolean"
  ));
  console.log(`Supabase fetch succeeded; ${products.length} current-month products are visible.`);

  const retailProducts = await fetchRetailCatalog();
  assert.ok(Array.isArray(retailProducts));
  console.log(`Supabase retail fetch succeeded; ${retailProducts.length} retail products are visible.`);

  const { error: seasonalSchemaError } = await supabase
    .from("seasonal_produce")
    .select("sku,product_type")
    .limit(1);
  assert.ifError(seasonalSchemaError);

  const { error: anonymousOrderError } = await supabase.rpc("place_wholesale_order", {
    p_items: [{ kind: "fruit", productId: "1", quantity: 10 }],
    p_delivery_name: "Test",
    p_delivery_phone: "00000",
    p_delivery_address: "Test address"
  });
  assert.ok(anonymousOrderError, "Anonymous users must not be able to place orders.");
  assert.equal(anonymousOrderError.code, "42501", "The order function must exist but deny anonymous execution.");
});
