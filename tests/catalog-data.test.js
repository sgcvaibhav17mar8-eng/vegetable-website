import test from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";

const catalog = {
  wholesale_fruit_categories: [
    { id: "fruit-fresh", category_name: "Fresh Fruits" },
    { id: "fruit-premium", category_name: "Premium Fruits" }
  ],
  wholesale_fruits: [
    {
      id: "fruit-1", fruit_name: "Mango", variety: "Alphonso", origin: "Ratnagiri",
      wholesale_price: 100, minimum_quantity: 5, unit: "KG", image_url: "",
      is_available: true, category_id: "fruit-premium"
    },
    {
      id: "fruit-2", fruit_name: "Apple", variety: "Red", origin: "Kashmir",
      wholesale_price: 80, minimum_quantity: 10, unit: "KG", image_url: "",
      is_available: false, category_id: "fruit-fresh"
    }
  ],
  wholesale_vegetable_categories: [{ id: "veg-fresh", category_name: "Fresh Vegetables" }],
  wholesale_vegetables: [{
    id: "veg-1", vegetable_name: "Carrot", variety: "Nantes", origin: "Agra",
    wholesale_price: 40, minimum_quantity: 2, unit: "KG", image_url: "",
    is_available: true, category_id: "veg-fresh"
  }],
  seasonal_produce_categories: [{
    id: "seasonal-fruit", category_name: "Fresh Seasonal Fruits"
  }],
  seasonal_produce: [
    {
      id: "season-1", product_name: "Orange", variety: "Nagpur", origin: "Maharashtra",
      wholesale_price: 60, minimum_quantity: 3, unit: "KG", image_url: "",
      is_available: true, category_id: "seasonal-fruit"
    },
    {
      id: "season-2", product_name: "Grapes", variety: "Black", origin: "Nashik",
      wholesale_price: 90, minimum_quantity: 2, unit: "KG", image_url: "",
      is_available: true, category_id: "seasonal-fruit"
    }
  ],
  seasonal_produce_months: [
    { product_id: "season-1", month_number: 12 },
    { product_id: "season-2", month_number: 11 }
  ]
};

let failingTable = "";
globalThis.fetch = async (input) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const table = url.pathname.split("/").pop();
  if (table === failingTable) {
    return new Response(JSON.stringify({ message: "simulated database failure" }), {
      status: 500,
      headers: { "content-type": "application/json" }
    });
  }

  let rows = catalog[table] || [];
  if (table === "seasonal_produce_months") {
    const month = Number((url.searchParams.get("month_number") || "").replace("eq.", ""));
    rows = rows.filter((row) => row.month_number === month);
  }

  return new Response(JSON.stringify(rows), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}`
    }
  });
};

const { fetchWholesaleCatalog } = await import("../src/catalog-data.js");

test("catalog query maps product fields and only includes the selected seasonal month", async () => {
  const products = await fetchWholesaleCatalog(12);
  assert.equal(products.length, 4);
  assert.equal(products.find((product) => product.name === "Mango").price, 100);
  assert.equal(products.find((product) => product.name === "Mango").minimumQuantity, 5);
  assert.equal(products.find((product) => product.name === "Apple").isAvailable, false);
  assert.ok(products.some((product) => product.name === "Orange"));
  assert.ok(!products.some((product) => product.name === "Grapes"));
});

test("database query failures surface the table and database error", async () => {
  failingTable = "wholesale_fruits";
  await assert.rejects(
    fetchWholesaleCatalog(12),
    /Could not load wholesale_fruits: simulated database failure/
  );
  failingTable = "";
});
