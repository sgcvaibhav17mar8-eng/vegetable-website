import { fetchWholesaleCatalog, watchWholesaleCatalog } from "./catalog-data.js";
import { supabase } from "./supabase.js";
import {
  calculateTotal,
  formatRupees,
  matchesProductFilters,
  normalizeQuantity,
  productQuality,
  productSection
} from "./wholesale-utils.js";

const pageSize = 12;
const productGrid = document.querySelector("#wholesale-product-grid");
const resultCount = document.querySelector("#result-count");
const pagination = document.querySelector("#pagination");
const emptyProducts = document.querySelector("#empty-products");
const catalogStatus = document.querySelector("#catalog-status");
const searchInput = document.querySelector("#product-search");
const sortSelect = document.querySelector("#product-sort");
const inquiryDialog = document.querySelector("#inquiry-dialog");
const inquiryItemsElement = document.querySelector("#inquiry-items");
const inquiryEmpty = document.querySelector("#inquiry-empty");
const inquiryCount = document.querySelector("#inquiry-count");
const inquiryTrigger = document.querySelector(".inquiry-trigger");
const sendInquiryButton = document.querySelector("#send-inquiry-button");
const inquiryNote = document.querySelector("#inquiry-note");
const toast = document.querySelector("#wholesale-toast");
const cartStorageKey = "fruvego-wholesale-cart";
const storedCart = JSON.parse(window.localStorage.getItem(cartStorageKey) || "[]");
const selectedInquiries = new Map(Array.isArray(storedCart) ? storedCart : []);
let products = [];
let currentPage = 1;
let activeCategory = "all";
let toastTimer;
let catalogLoaded = false;

const productsById = () => new Map(products.map((product) => [product.id, product]));

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function addDetail(parent, label, value) {
  const detail = makeElement("p", "product-detail");
  detail.append(makeElement("span", "product-detail-label", `${label}: `));
  detail.append(document.createTextNode(value || "Not specified"));
  parent.append(detail);
}

function safeImageUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function makeProductCard(product) {
  const card = makeElement("article", "wholesale-product-card");
  card.dataset.productId = product.id;

  const imageWrap = makeElement("div", "product-image-wrap");
  const imageUrl = safeImageUrl(product.imageUrl);
  if (imageUrl) {
    const image = makeElement("img");
    image.src = imageUrl;
    image.alt = `Fresh ${product.name}`;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      image.hidden = true;
      imageWrap.append(makeElement("span", "image-fallback", "Image unavailable"));
    }, { once: true });
    imageWrap.append(image);
  } else {
    imageWrap.append(makeElement("span", "image-fallback", "Image unavailable"));
  }
  imageWrap.append(makeElement(
    "span",
    "quality-tag",
    productQuality(product) === "premium" ? "PREMIUM" : "FRESH"
  ));
  card.append(imageWrap);

  const copy = makeElement("div", "product-card-copy");
  copy.append(makeElement("h3", "", product.name));
  if (product.categoryName) {
    copy.append(makeElement("p", "product-category-label", product.categoryName));
  }
  addDetail(copy, "Variety", product.variety);
  addDetail(copy, "Origin", product.origin);

  const unit = String(product.unit || "KG");
  copy.append(makeElement(
    "p",
    "wholesale-price",
    product.price === null || !Number.isFinite(product.price)
      ? "Price on request"
      : `${formatRupees(product.price)} / ${unit}`
  ));
  copy.append(makeElement(
    "p",
    "minimum-order",
    `Minimum order: ${product.minimumQuantity} ${unit}`
  ));

  const availability = makeElement(
    "p",
    `availability-status${product.isAvailable ? " is-available" : " is-unavailable"}`,
    product.isAvailable ? "AVAILABLE" : "OUT OF STOCK"
  );
  availability.setAttribute("aria-label", `Availability: ${availability.textContent}`);
  copy.append(availability);

  const quantityLabel = makeElement("label", "wholesale-quantity-label", `Quantity (${unit})`);
  const quantityControls = makeElement("div", "wholesale-quantity-control");
  const quantity = makeElement("input", "product-quantity");
  quantity.type = "number";
  quantity.min = String(product.minimumQuantity);
  quantity.step = "any";
  quantity.value = String(normalizeQuantity(
    selectedInquiries.get(product.id) || product.minimumQuantity,
    product.minimumQuantity
  ));
  quantity.inputMode = "decimal";
  quantity.disabled = !product.isAvailable;
  quantity.setAttribute("aria-label", `Quantity in ${unit} for ${product.name}`);

  const decrease = makeElement("button", "quantity-step-button", "−");
  decrease.type = "button";
  decrease.dataset.quantityStep = "-1";
  decrease.setAttribute("aria-label", `Decrease ${product.name} quantity`);
  decrease.disabled = !product.isAvailable;
  const increase = makeElement("button", "quantity-step-button", "+");
  increase.type = "button";
  increase.dataset.quantityStep = "1";
  increase.setAttribute("aria-label", `Increase ${product.name} quantity`);
  increase.disabled = !product.isAvailable;
  quantityControls.append(decrease, quantity, increase);
  quantityLabel.append(quantityControls);
  copy.append(quantityLabel);

  const total = calculateTotal(product.price, Number(quantity.value));
  const totalElement = makeElement(
    "p",
    "product-total",
    `Total: ${formatRupees(total)}`
  );
  totalElement.dataset.productTotal = product.id;
  copy.append(totalElement);

  const addButton = makeElement(
    "button",
    "add-inquiry-button",
    selectedInquiries.has(product.id) ? "Update Inquiry" : "Add to Inquiry"
  );
  addButton.type = "button";
  addButton.dataset.addInquiry = product.id;
  addButton.disabled = !product.isAvailable;
  copy.append(addButton);
  card.append(copy);
  return card;
}

function getFilteredProducts() {
  const selectedQuality = [...document.querySelectorAll('input[name="quality"]:checked')]
    .map((input) => input.value);
  const quality = selectedQuality.length === 1 ? selectedQuality[0] : "all";
  const availability = [...document.querySelectorAll('input[name="availability"]:checked')]
    .map((input) => input.value);
  const search = searchInput.value.trim();
  const filtered = products.filter((product) => {
    const matchesAvailability = availability.length === 0
      || availability.includes(product.isAvailable ? "available" : "unavailable");
    return matchesAvailability && matchesProductFilters(product, {
      category: activeCategory,
      quality,
      search
    });
  });
  const sortBy = sortSelect.value;

  filtered.sort((a, b) => {
    const sectionOrder = productSection(a).localeCompare(productSection(b));
    if (sectionOrder) return sectionOrder;
    if (sortBy === "name-desc") return b.name.localeCompare(a.name);
    if (sortBy === "price-asc") {
      return (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY);
    }
    if (sortBy === "price-desc") {
      return (b.price ?? Number.NEGATIVE_INFINITY) - (a.price ?? Number.NEGATIVE_INFINITY);
    }
    return a.name.localeCompare(b.name);
  });
  return filtered;
}

function renderPagination(totalItems) {
  const pageCount = Math.ceil(totalItems / pageSize);
  pagination.replaceChildren();
  pagination.hidden = pageCount <= 1;
  if (pageCount <= 1) return;

  const addPageButton = (label, page, accessibleLabel) => {
    const button = makeElement("button", `page-button${page === currentPage ? " is-current" : ""}`, label);
    button.type = "button";
    button.dataset.page = String(page);
    button.setAttribute("aria-label", accessibleLabel || `Page ${page}`);
    if (page === currentPage) button.setAttribute("aria-current", "page");
    pagination.append(button);
  };

  if (currentPage > 1) addPageButton("‹", currentPage - 1, "Previous page");
  const firstPage = Math.max(1, Math.min(currentPage - 1, pageCount - 2));
  const lastPage = Math.min(pageCount, firstPage + 2);
  for (let page = firstPage; page <= lastPage; page += 1) {
    addPageButton(String(page), page);
  }
  if (currentPage < pageCount) addPageButton("›", currentPage + 1, "Next page");
}

function renderProducts() {
  const filtered = getFilteredProducts();
  const pageCount = Math.ceil(filtered.length / pageSize);
  currentPage = Math.min(Math.max(currentPage, 1), Math.max(pageCount, 1));
  const start = (currentPage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  resultCount.textContent = filtered.length
    ? `Showing ${start + 1}–${start + visible.length} of ${filtered.length} products`
    : "Showing 0 of 0 products";
  productGrid.replaceChildren();

  let section = "";
  visible.forEach((product) => {
    const nextSection = productSection(product);
    if (nextSection !== section) {
      productGrid.append(makeElement("h2", "product-section-title", nextSection));
      section = nextSection;
    }
    productGrid.append(makeProductCard(product));
  });

  productGrid.hidden = visible.length === 0;
  emptyProducts.hidden = filtered.length !== 0;
  emptyProducts.textContent = products.length === 0
    ? "No wholesale products are visible from Supabase. Add products to the existing tables and verify their public SELECT RLS policies."
    : activeCategory === "seasonal" && !products.some((product) => product.kind === "seasonal")
      ? "No seasonal availability is configured for this month. An administrator can set product months in the admin dashboard."
    : "No produce matches your search or selected filters.";
  renderPagination(filtered.length);
}

function updateInquiryCount() {
  const count = [...selectedInquiries.values()]
    .reduce((total, quantity) => total + normalizeQuantity(quantity), 0);
  inquiryCount.textContent = String(count);
  inquiryTrigger.setAttribute("aria-label", `Review inquiry list, ${count} kg`);
  sendInquiryButton.disabled = selectedInquiries.size === 0;
}

function persistInquiryCart() {
  window.localStorage.setItem(cartStorageKey, JSON.stringify([...selectedInquiries.entries()]));
}

function renderInquiryItems() {
  inquiryItemsElement.replaceChildren();
  const catalog = productsById();
  selectedInquiries.forEach((quantity, id) => {
    if (!catalog.has(id) || !catalog.get(id).isAvailable) selectedInquiries.delete(id);
  });
  persistInquiryCart();
  const entries = [...selectedInquiries.entries()];
  inquiryEmpty.hidden = entries.length > 0;

  entries.forEach(([id, selectedQuantity]) => {
    const product = catalog.get(id);
    const quantity = normalizeQuantity(selectedQuantity, product.minimumQuantity);
    const row = makeElement("article", "inquiry-row");
    const imageUrl = safeImageUrl(product.imageUrl);
    if (imageUrl) {
      const image = makeElement("img");
      image.src = imageUrl;
      image.alt = "";
      image.loading = "lazy";
      row.append(image);
    }

    const description = makeElement("div");
    description.append(makeElement("h3", "", product.name));
    description.append(makeElement(
      "p",
      "",
      `${formatRupees(product.price)} / ${product.unit} · Total: ${formatRupees(
        calculateTotal(product.price, quantity)
      )}`
    ));
    row.append(description);

    const quantityLabel = makeElement("label", "inquiry-quantity", `Quantity (${product.unit})`);
    const quantityInput = makeElement("input");
    quantityInput.type = "number";
    quantityInput.min = String(product.minimumQuantity);
    quantityInput.step = "any";
    quantityInput.value = String(quantity);
    quantityInput.dataset.inquiryQuantity = id;
    quantityLabel.append(quantityInput);
    row.append(quantityLabel);

    const removeButton = makeElement("button", "remove-inquiry-item", "×");
    removeButton.type = "button";
    removeButton.dataset.removeInquiry = id;
    removeButton.setAttribute("aria-label", `Remove ${product.name}`);
    row.append(removeButton);
    inquiryItemsElement.append(row);
  });

  updateInquiryCount();
}

function resetListing() {
  currentPage = 1;
  renderProducts();
}

function announceAddedProduct(name) {
  toast.textContent = `${name} added to your inquiry.`;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

async function loadCatalog() {
  catalogStatus.hidden = false;
  catalogStatus.classList.remove("is-error");
  catalogStatus.textContent = "Loading products from Supabase…";
  try {
    products = await fetchWholesaleCatalog();
    catalogLoaded = true;
    catalogStatus.hidden = true;
    renderInquiryItems();
    renderProducts();
  } catch (error) {
    console.error("Supabase wholesale catalogue request failed:", error);
    catalogStatus.classList.add("is-error");
    catalogStatus.setAttribute("role", "alert");
    catalogStatus.textContent = `Unable to load wholesale products. ${error.message}`;
    resultCount.textContent = "Products could not be loaded";
    if (!catalogLoaded) {
      productGrid.hidden = true;
      emptyProducts.hidden = true;
      pagination.hidden = true;
    }
  }
}

document.querySelector(".menu-toggle").addEventListener("click", (event) => {
  const toggle = event.currentTarget;
  const isOpen = toggle.getAttribute("aria-expanded") === "true";
  toggle.setAttribute("aria-expanded", String(!isOpen));
  toggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
  document.querySelector("#primary-nav").classList.toggle("is-open", !isOpen);
});

document.querySelector("#primary-nav").addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    const menuToggle = document.querySelector(".menu-toggle");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    document.querySelector("#primary-nav").classList.remove("is-open");
  }
});

document.querySelector("#product-search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  resetListing();
});
searchInput.addEventListener("input", resetListing);

document.querySelectorAll(".category-option").forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    document.querySelectorAll(".category-option").forEach((option) => {
      const isActive = option === button;
      option.classList.toggle("is-active", isActive);
      option.setAttribute("aria-pressed", String(isActive));
    });
    resetListing();
  });
});

document.querySelectorAll('input[name="quality"]').forEach((input) => {
  input.addEventListener("change", resetListing);
});
document.querySelectorAll('input[name="availability"]').forEach((input) => {
  input.addEventListener("change", resetListing);
});
sortSelect.addEventListener("change", resetListing);

productGrid.addEventListener("input", (event) => {
  const quantity = event.target.closest(".product-quantity");
  if (!quantity) return;
  const product = productsById().get(quantity.closest("[data-product-id]").dataset.productId);
  if (!product) return;
  const total = calculateTotal(product.price, normalizeQuantity(quantity.value, product.minimumQuantity));
  const totalElement = productGrid.querySelector(`[data-product-total="${CSS.escape(product.id)}"]`);
  if (totalElement) totalElement.textContent = `Total: ${formatRupees(total)}`;
});

productGrid.addEventListener("change", (event) => {
  const quantity = event.target.closest(".product-quantity");
  if (!quantity) return;
  const product = productsById().get(quantity.closest("[data-product-id]").dataset.productId);
  if (!product) return;
  quantity.value = String(normalizeQuantity(quantity.value, product.minimumQuantity));
  quantity.dispatchEvent(new Event("input", { bubbles: true }));
});

productGrid.addEventListener("click", (event) => {
  const stepButton = event.target.closest("[data-quantity-step]");
  if (stepButton) {
    const card = stepButton.closest("[data-product-id]");
    const product = productsById().get(card.dataset.productId);
    const quantityInput = card.querySelector(".product-quantity");
    if (!product || !quantityInput || !product.isAvailable) return;
    quantityInput.value = String(normalizeQuantity(
      Number(quantityInput.value) + Number(stepButton.dataset.quantityStep),
      product.minimumQuantity
    ));
    quantityInput.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }

  const addButton = event.target.closest("[data-add-inquiry]");
  if (!addButton) return;
  const product = productsById().get(addButton.dataset.addInquiry);
  if (!product || !product.isAvailable) return;
  const card = addButton.closest("[data-product-id]");
  const quantity = normalizeQuantity(
    Number(card.querySelector(".product-quantity").value),
    product.minimumQuantity
  );
  selectedInquiries.set(product.id, quantity);
  persistInquiryCart();
  renderProducts();
  renderInquiryItems();
  announceAddedProduct(product.name);
});

pagination.addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (!button) return;
  currentPage = Number(button.dataset.page);
  renderProducts();
  document.querySelector(".wholesale-products").scrollIntoView({ behavior: "smooth", block: "start" });
});

inquiryTrigger.addEventListener("click", () => {
  renderInquiryItems();
  inquiryDialog.showModal();
});
document.querySelector(".dialog-close").addEventListener("click", () => inquiryDialog.close());
inquiryDialog.addEventListener("click", (event) => {
  if (event.target === inquiryDialog) inquiryDialog.close();
});

inquiryItemsElement.addEventListener("change", (event) => {
  const input = event.target.closest("[data-inquiry-quantity]");
  if (!input) return;
  const product = productsById().get(input.dataset.inquiryQuantity);
  if (!product || !product.isAvailable) return;
  selectedInquiries.set(
    product.id,
    normalizeQuantity(Number(input.value), product.minimumQuantity)
  );
  renderInquiryItems();
  renderProducts();
});

inquiryItemsElement.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-inquiry]");
  if (!button) return;
  selectedInquiries.delete(button.dataset.removeInquiry);
  persistInquiryCart();
  renderProducts();
  renderInquiryItems();
});

document.querySelector("#inquiry-submit-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const catalog = productsById();
  const currentItems = [...selectedInquiries.entries()].filter(
    ([id]) => catalog.has(id) && catalog.get(id).isAvailable
  );
  if (currentItems.length === 0) return;

  const formData = new FormData(event.currentTarget);
  const contactName = String(formData.get("contact-name")).trim();
  const lines = currentItems.map(([id, selectedQuantity]) => {
    const product = catalog.get(id);
    const quantity = normalizeQuantity(selectedQuantity, product.minimumQuantity);
    return `${product.name} — ${quantity} ${product.unit} — ${
      formatRupees(product.price)
    } / ${product.unit} — total ${formatRupees(calculateTotal(product.price, quantity))}`;
  });
  if (currentItems.some(([id]) => catalog.get(id).price === null)) {
    const contactEmail = String(formData.get("contact-email")).trim();
    const subject = encodeURIComponent("FRUVEGO wholesale produce price request");
    const body = encodeURIComponent(
      `Business/contact name: ${contactName}\nEmail: ${contactEmail}\n\nRequested produce:\n${lines.join("\n")}`
    );
    inquiryNote.textContent = "Your email app will open with this price request.";
    window.location.href = `mailto:wholesale@fruvego.com?subject=${subject}&body=${body}`;
    return;
  }
  void placeOrder(currentItems, contactName);
});

async function placeOrder(currentItems, contactName) {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    inquiryNote.textContent = `Unable to verify your account: ${sessionError.message}`;
    return;
  }
  if (!sessionData.session) {
    inquiryNote.textContent = "Sign in or create a customer account to place an order.";
    return;
  }
  const form = document.querySelector("#inquiry-submit-form");
  const formData = new FormData(form);
  const deliveryPhone = String(formData.get("delivery-phone")).trim();
  const deliveryAddress = String(formData.get("delivery-address")).trim();
  if (!deliveryPhone || !deliveryAddress) {
    inquiryNote.textContent = "Add a delivery phone number and address before ordering.";
    return;
  }
  const catalog = productsById();
  const items = currentItems.map(([id, quantity]) => {
    const product = catalog.get(id);
    return {
      kind: product.kind,
      productId: String(product.sourceId),
      quantity: normalizeQuantity(quantity, product.minimumQuantity)
    };
  });
  sendInquiryButton.disabled = true;
  inquiryNote.textContent = "Placing your order…";
  const { data, error } = await supabase.rpc("place_wholesale_order", {
    p_items: items,
    p_delivery_name: contactName,
    p_delivery_phone: deliveryPhone,
    p_delivery_address: deliveryAddress
  });
  sendInquiryButton.disabled = false;
  if (error) {
    inquiryNote.textContent = `Order could not be placed: ${error.message}`;
    return;
  }
  selectedInquiries.clear();
  persistInquiryCart();
  renderProducts();
  renderInquiryItems();
  inquiryNote.textContent = `Order ${String(data).slice(0, 8)} placed. Track it in your customer account.`;
}

loadCatalog();
watchWholesaleCatalog(
  () => loadCatalog(),
  (error) => {
    console.error("Supabase realtime catalogue updates are unavailable:", error);
    catalogStatus.hidden = false;
    catalogStatus.classList.add("is-error");
    catalogStatus.setAttribute("role", "alert");
    catalogStatus.textContent = "Live price and availability updates are unavailable. Refresh to load the latest catalogue.";
  }
);
window.addEventListener("focus", () => loadCatalog());
