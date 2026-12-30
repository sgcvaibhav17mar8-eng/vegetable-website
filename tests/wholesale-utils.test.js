import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateTotal,
  formatRupees,
  matchesProductFilters,
  normalizeQuantity,
  productSection
} from "../src/wholesale-utils.js";

test("price totals use the selected quantity and reject invalid values", () => {
  assert.equal(calculateTotal(100, 20), 2000);
  assert.equal(calculateTotal(null, 20), null);
});

test("quantity cannot fall below the database minimum", () => {
  assert.equal(normalizeQuantity(3, 5), 5);
  assert.equal(normalizeQuantity(8, 5), 8);
  assert.equal(normalizeQuantity(0, 5), 5);
});

test("rupee values are formatted for wholesale display", () => {
  assert.equal(formatRupees(2000), "₹2,000");
  assert.equal(formatRupees(null), "Price on request");
});

test("category names determine fresh and premium product sections", () => {
  assert.equal(productSection({ kind: "fruit", categoryName: "Premium Fruits" }), "Premium Fruits");
  assert.equal(productSection({ kind: "vegetable", categoryName: "Fresh Vegetables" }), "Fresh Vegetables");
  assert.equal(
    productSection({ kind: "seasonal", categoryName: "Premium Seasonal Fruits" }),
    "Premium Seasonal Fruits"
  );
});

test("search, category, and fresh/premium filters compose", () => {
  const product = {
    kind: "fruit",
    name: "Mango",
    variety: "Alphonso",
    origin: "Ratnagiri",
    categoryName: "Premium Fruits"
  };
  assert.equal(matchesProductFilters(product, {
    category: "fruits", quality: "premium", search: "alphonso"
  }), true);
  assert.equal(matchesProductFilters(product, {
    category: "vegetables", quality: "all", search: ""
  }), false);
});
