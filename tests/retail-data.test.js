import test from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://retail-test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";

globalThis.fetch = async (input) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  assert.equal(url.pathname, "/rest/v1/products");
  return new Response(JSON.stringify([{
    id: 8,
    name: "Pear",
    description: "Conference",
    unit: "KG",
    image_url: "https://example.test/pear.webp",
    is_available: true,
    category_id: 3,
    categories: { name: "Fresh Fruits" },
    product_prices: [{ retail_price: "125.50" }]
  }]), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "content-range": "0-0/1"
    }
  });
};

const { fetchRetailCatalog } = await import("../src/retail-data.js");

test("retail products, category and retail price are read from their related tables", async () => {
  const [product] = await fetchRetailCatalog();
  assert.equal(product.name, "Pear");
  assert.equal(product.categoryName, "Fresh Fruits");
  assert.equal(product.price, 125.5);
  assert.equal(product.isAvailable, true);
});
