import { supabase } from "./supabase.js";
import { fetchRetailCatalog } from "./retail-data.js";
import { formatRupees } from "./wholesale-utils.js";

const grid = document.querySelector("#retail-product-grid");
const status = document.querySelector("#retail-catalog-status");

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function safeImageUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function renderProduct(product) {
  const card = makeElement("article", "product-card");
  card.dataset.product = product.name;
  card.dataset.price = product.price === null ? "" : String(product.price);
  card.dataset.productId = String(product.id);

  const photo = makeElement("div", "product-photo");
  const imageUrl = safeImageUrl(product.imageUrl);
  if (imageUrl) {
    const image = makeElement("img");
    image.src = imageUrl;
    image.alt = `${product.name}${product.description ? ` — ${product.description}` : ""}`;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      image.hidden = true;
      photo.append(makeElement("span", "retail-image-fallback", "Image unavailable"));
    }, { once: true });
    photo.append(image);
  } else {
    photo.append(makeElement("span", "retail-image-fallback", "Image unavailable"));
  }
  const wishlist = makeElement("button", "wish-button", "♡");
  wishlist.type = "button";
  wishlist.setAttribute("aria-label", `Add ${product.name} to wishlist`);
  wishlist.setAttribute("aria-pressed", "false");
  photo.append(wishlist);

  const info = makeElement("div", "product-info");
  info.append(makeElement("div", "product-category", product.categoryName.toLocaleUpperCase()));
  info.append(makeElement("h3", "", product.name));
  if (product.description) info.append(makeElement("p", "product-description", product.description));
  const purchase = makeElement("div", "product-buy");
  const price = makeElement("div", "price");
  price.append(document.createTextNode(
    product.price === null || !Number.isFinite(product.price) ? "Price on request" : formatRupees(product.price)
  ));
  if (product.price !== null && Number.isFinite(product.price)) {
    price.append(makeElement("small", "", `/ ${product.unit}`));
  }
  const quantity = makeElement("div", "quantity-control");
  const minus = makeElement("button", "quantity-minus", "−");
  minus.type = "button";
  minus.setAttribute("aria-label", `Decrease ${product.name} quantity`);
  const selectedQuantity = makeElement("span", "", "1");
  const plus = makeElement("button", "quantity-plus", "+");
  plus.type = "button";
  plus.setAttribute("aria-label", `Increase ${product.name} quantity`);
  quantity.append(minus, selectedQuantity, plus);
  purchase.append(price, quantity);
  info.append(purchase);
  const add = makeElement("button", "add-cart");
  add.type = "button";
  add.disabled = !product.isAvailable || product.price === null;
  add.append(document.createTextNode(product.isAvailable ? "Add to cart " : "Out of stock "));
  add.append(makeElement("span", "", product.isAvailable ? "+" : "×"));
  info.append(add);
  card.append(photo, info);
  return card;
}

async function loadRetailCatalog() {
  status.hidden = false;
  status.textContent = "Loading retail products…";
  status.classList.remove("is-error");
  try {
    const products = await fetchRetailCatalog();
    grid.replaceChildren();
    if (!products.length) {
      status.textContent = "No retail products are currently listed in Supabase.";
      return;
    }
    products.forEach((product) => grid.append(renderProduct(product)));
    status.hidden = true;
  } catch (error) {
    console.error("Supabase retail catalogue request failed:", error);
    status.classList.add("is-error");
    status.setAttribute("role", "alert");
    status.textContent = `Unable to load retail products. ${error.message}`;
  }
}

grid.addEventListener("click", (event) => {
  const card = event.target.closest(".product-card");
  if (!card) return;
  const quantity = card.querySelector(".quantity-control span");
  if (event.target.closest(".quantity-minus")) {
    quantity.textContent = String(Math.max(1, Number(quantity.textContent) - 1));
  } else if (event.target.closest(".quantity-plus")) {
    quantity.textContent = String(Number(quantity.textContent) + 1);
  } else if (event.target.closest(".wish-button")) {
    const button = event.target.closest(".wish-button");
    const loved = button.classList.toggle("is-loved");
    button.textContent = loved ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(loved));
  } else if (event.target.closest(".add-cart")) {
    const addButton = event.target.closest(".add-cart");
    const quantityToAdd = Number(quantity.textContent);
    const cartCount = document.querySelector(".cart-count");
    const cartButton = document.querySelector(".cart-button");
    const count = Number(cartCount.textContent) + quantityToAdd;
    cartCount.textContent = String(count);
    cartButton.setAttribute("aria-label", `Shopping cart, ${count} items`);
    addButton.classList.add("added");
    addButton.textContent = "Added ✓";
    window.setTimeout(() => {
      addButton.classList.remove("added");
      addButton.textContent = "Add to cart +";
    }, 1100);
  }
});

let retailChannel = supabase.channel("retail-catalog-changes");
["products", "categories", "product_prices"].forEach((table) => {
  retailChannel = retailChannel.on("postgres_changes", {
    event: "*",
    schema: "public",
    table
  }, () => loadRetailCatalog());
});
retailChannel.subscribe((status, error) => {
  if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
    console.error("Supabase retail catalogue updates are unavailable:", error || status);
  }
});
loadRetailCatalog();
