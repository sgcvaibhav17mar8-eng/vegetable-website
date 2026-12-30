const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

export function calculateTotal(price, quantity) {
  if (!Number.isFinite(price) || !Number.isFinite(quantity)) return null;
  return price * quantity;
}

export function formatRupees(amount) {
  return Number.isFinite(amount) ? inrFormatter.format(amount) : "Price on request";
}

export function normalizeQuantity(value, minimum = 1) {
  const minimumValue = Number.isFinite(Number(minimum)) && Number(minimum) > 0
    ? Number(minimum)
    : 1;
  const quantity = Number(value);
  return Number.isFinite(quantity) && quantity > 0
    ? Math.max(quantity, minimumValue)
    : minimumValue;
}

export function productQuality(product) {
  return /premium/i.test(product.categoryName) ? "premium" : "fresh";
}

export function productSection(product) {
  const category = product.categoryName.toLocaleLowerCase();
  const quality = productQuality(product) === "premium" ? "Premium" : "Fresh";

  if (product.kind === "fruit") return `${quality} Fruits`;
  if (product.kind === "vegetable") return `${quality} Vegetables`;

  const produceType = product.productType?.toLocaleLowerCase() === "fruit"
    || /\bfruit(s)?\b/.test(category)
    ? "Fruits"
    : product.productType?.toLocaleLowerCase() === "vegetable"
      || /\bvegetable(s)?\b|\bveg\b/.test(category)
      ? "Vegetables"
      : "Produce";
  return produceType === "Produce"
    ? (product.categoryName || "Seasonal Produce")
    : `${quality} Seasonal ${produceType}`;
}

export function matchesProductFilters(product, { category, quality, search }) {
  const categoryMatch = category === "all"
    || (category === "fruits" && product.kind === "fruit")
    || (category === "vegetables" && product.kind === "vegetable")
    || (category === "seasonal" && product.kind === "seasonal");
  const qualityMatch = quality === "all" || productQuality(product) === quality;
  const searchableText = [
    product.name, product.variety, product.origin, product.categoryName
  ].join(" ").toLocaleLowerCase();
  const searchMatch = !search || searchableText.includes(search.toLocaleLowerCase());
  return categoryMatch && qualityMatch && searchMatch;
}
