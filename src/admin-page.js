import { supabase } from "./supabase.js";
import {
  catalogTypes,
  deleteCatalogProduct,
  deleteRetailProduct,
  fetchAdminCatalog,
  fetchAdminRetailCatalog,
  fetchAdminOrders,
  removeProductImage,
  saveCatalogProduct,
  saveRetailProduct,
  saveSeasonalMonths,
  updateOrderStatus,
  uploadProductImage
} from "./admin-data.js";

const loginPanel = document.querySelector("#admin-login-panel");
const loginForm = document.querySelector("#admin-login-form");
const content = document.querySelector("#admin-content");
const message = document.querySelector("#admin-message");
const signOutButton = document.querySelector("#admin-signout");
const productForm = document.querySelector("#product-form");
const productType = document.querySelector("#admin-product-type");
const existingProduct = document.querySelector("#admin-existing-product");
const categorySelect = document.querySelector("#admin-category");
const seasonalKindField = document.querySelector("#seasonal-kind-field");
const seasonalSkuField = document.querySelector("#seasonal-sku-field");
const seasonalMonthField = document.querySelector("#seasonal-month-field");
const monthGrid = document.querySelector("#admin-month-grid");
const deleteButton = document.querySelector("#admin-delete-product");
const ordersElement = document.querySelector("#admin-orders");
const retailForm = document.querySelector("#retail-product-form");
const retailExisting = document.querySelector("#admin-retail-existing");
const retailCategory = document.querySelector("#admin-retail-category");
const retailDelete = document.querySelector("#admin-retail-delete");

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
let catalog;
let retailCatalog;
let currentUser;

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("is-error", isError);
}

function addOption(select, value, text) {
  const option = document.createElement("option");
  option.value = String(value);
  option.textContent = text;
  select.append(option);
}

function typeData(type = productType.value) {
  return catalogTypes[type];
}

function activeProduct() {
  const selectedId = existingProduct.value;
  if (!selectedId) return null;
  return catalog[productType.value].products.find((product) => String(product.id) === selectedId) || null;
}

function activeRetailProduct() {
  return retailCatalog?.products.find((product) => String(product.id) === retailExisting.value) || null;
}

function fillRetailForm(product = null) {
  retailForm.reset();
  retailExisting.replaceChildren();
  addOption(retailExisting, "", "Add a new product");
  retailCatalog.products.forEach((entry) => addOption(retailExisting, entry.id, entry.name));
  if (product) retailExisting.value = String(product.id);
  retailCategory.replaceChildren();
  retailCatalog.categories.forEach((category) => addOption(retailCategory, category.id, category.name));
  if (product) {
    retailCategory.value = String(product.category_id || "");
    retailForm.elements.name.value = product.name;
    retailForm.elements.description.value = product.description || "";
    retailForm.elements.unit.value = product.unit || "KG";
    retailForm.elements.imageUrl.value = product.image_url || "";
    retailForm.elements.isAvailable.checked = product.is_available ?? true;
    const price = Array.isArray(product.product_prices) ? product.product_prices[0] : product.product_prices;
    retailForm.elements.retailPrice.value = price?.retail_price ?? "";
    retailForm.elements.wholesalePrice.value = price?.wholesale_price ?? "";
  }
  retailDelete.hidden = !product;
}

function refreshCategories(selectedId = "") {
  categorySelect.replaceChildren();
  for (const category of catalog[productType.value].categories) {
    addOption(categorySelect, category.id, category.category_name);
  }
  if (selectedId) categorySelect.value = String(selectedId);
  seasonalKindField.hidden = productType.value !== "seasonal";
  seasonalSkuField.hidden = productType.value !== "seasonal";
  seasonalMonthField.hidden = productType.value !== "seasonal";
}

function refreshProducts(selectedId = "") {
  existingProduct.replaceChildren();
  addOption(existingProduct, "", "Add a new product");
  const config = typeData();
  catalog[productType.value].products.forEach((product) => {
    addOption(existingProduct, product.id, product[config.nameColumn]);
  });
  if (selectedId) existingProduct.value = String(selectedId);
}

function renderMonths(productId) {
  monthGrid.replaceChildren();
  const selectedMonths = new Set(
    catalog.months
      .filter((entry) => String(entry.product_id) === String(productId))
      .map((entry) => Number(entry.month_number))
  );
  monthNames.forEach((name, index) => {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "months";
    checkbox.value = String(index + 1);
    checkbox.checked = selectedMonths.has(index + 1);
    label.append(checkbox, document.createTextNode(name));
    monthGrid.append(label);
  });
}

function fillForm(product) {
  const selectedType = productType.value;
  productForm.reset();
  productType.value = selectedType;
  refreshProducts(product?.id || "");
  refreshCategories(product?.category_id || "");
  const form = productForm.elements;
  const config = typeData();
  form.name.value = product?.[config.nameColumn] || "";
  form.variety.value = product?.variety || "";
  form.origin.value = product?.origin || "";
  form.price.value = product?.wholesale_price ?? "";
  form.minimumQuantity.value = product?.minimum_quantity ?? 10;
  form.unit.value = product?.unit || "KG";
  form.imageUrl.value = product?.image_url || "";
  form.isAvailable.checked = product?.is_available ?? true;
  if (productType.value === "seasonal") {
    form.productType.value = product?.product_type || "Fruit";
    form.sku.value = product?.sku || "";
  }
  deleteButton.hidden = !product;
  renderMonths(product?.id);
}

function renderOrders(orders) {
  ordersElement.replaceChildren();
  if (!orders.length) {
    const empty = document.createElement("p");
    empty.className = "admin-message";
    empty.textContent = "No customer orders yet.";
    ordersElement.append(empty);
    return;
  }

  orders.forEach((order) => {
    const card = document.createElement("article");
    card.className = "admin-order-card";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = `Order ${order.id.slice(0, 8)} · ${new Date(order.created_at).toLocaleString()}`;
    details.append(title);
    [
      `Customer: ${order.customer_email || order.user_id}`,
      `Delivery: ${order.delivery_name} · ${order.delivery_phone}`,
      `Address: ${order.delivery_address}`,
      `Total: ₹${Number(order.total).toLocaleString("en-IN")}`
    ].forEach((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      details.append(paragraph);
    });

    const status = document.createElement("select");
    status.setAttribute("aria-label", `Status for order ${order.id}`);
    ["pending", "confirmed", "preparing", "dispatched", "delivered", "cancelled"]
      .forEach((value) => addOption(status, value, value[0].toUpperCase() + value.slice(1)));
    status.value = order.status;
    status.addEventListener("change", async () => {
      try {
        await updateOrderStatus(order.id, status.value);
        showMessage(`Order ${order.id.slice(0, 8)} updated.`);
      } catch (error) {
        showMessage(error.message, true);
        status.value = order.status;
      }
    });

    const lines = document.createElement("div");
    lines.className = "admin-order-items";
    (order.wholesale_order_items || []).forEach((item) => {
      const line = document.createElement("p");
      line.textContent = `${item.product_name}: ${item.quantity} ${item.unit} × ₹${item.unit_price} = ₹${item.line_total}`;
      lines.append(line);
    });
    card.append(details, status, lines);
    ordersElement.append(card);
  });
}

async function loadOrders() {
  try {
    renderOrders(await fetchAdminOrders());
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function loadCatalog() {
  [catalog, retailCatalog] = await Promise.all([fetchAdminCatalog(), fetchAdminRetailCatalog()]);
  refreshProducts();
  refreshCategories();
  fillForm(null);
  fillRetailForm();
}

async function setUser(user) {
  currentUser = user;
  if (!user) {
    loginPanel.hidden = false;
    content.hidden = true;
    signOutButton.hidden = true;
    return;
  }
  if (user.app_metadata?.role !== "admin") {
    loginPanel.hidden = false;
    content.hidden = true;
    signOutButton.hidden = false;
    showMessage("This account is signed in but does not have the trusted administrator role.", true);
    return;
  }
  loginPanel.hidden = true;
  content.hidden = false;
  signOutButton.hidden = false;
  showMessage(`Signed in as administrator: ${user.email}`);
  try {
    await loadCatalog();
    await loadOrders();
  } catch (error) {
    showMessage(error.message, true);
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("Signing in…");
  const form = new FormData(loginForm);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email")).trim(),
    password: String(form.get("password"))
  });
  if (error) {
    showMessage(error.message, true);
    return;
  }
  await setUser(data.user);
});

signOutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showMessage(error.message, true);
  else {
    showMessage("");
    await setUser(null);
  }
});

productType.addEventListener("change", () => {
  refreshProducts();
  refreshCategories();
  fillForm(null);
});

existingProduct.addEventListener("change", () => fillForm(activeProduct()));

document.querySelector("#admin-clear-form").addEventListener("click", () => fillForm(null));

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || currentUser.app_metadata?.role !== "admin") {
    showMessage("Administrator authentication is required.", true);
    return;
  }
  const form = new FormData(productForm);
  const existing = activeProduct();
  const selectedFile = form.get("imageFile");
  const values = {
    name: String(form.get("name")),
    categoryId: form.get("categoryId"),
    variety: String(form.get("variety")),
    origin: String(form.get("origin")),
    price: String(form.get("price")),
    minimumQuantity: String(form.get("minimumQuantity")),
    unit: String(form.get("unit")),
    imageUrl: String(form.get("imageUrl")),
    isAvailable: form.get("isAvailable") === "on",
    productType: String(form.get("productType")),
    sku: String(form.get("sku"))
  };
  if (!values.categoryId || !catalog[productType.value].categories.some(
    (category) => String(category.id) === String(values.categoryId)
  )) {
    showMessage("Choose a category from the existing category records.", true);
    return;
  }
  if (values.price !== "" && (!Number.isFinite(Number(values.price)) || Number(values.price) < 0)) {
    showMessage("Wholesale price must be a non-negative number.", true);
    return;
  }
  if (productType.value === "seasonal" && !existing && !values.sku.trim()) {
    showMessage("Enter a unique SKU for this seasonal product.", true);
    return;
  }
  if (!Number.isFinite(Number(values.minimumQuantity)) || Number(values.minimumQuantity) <= 0) {
    showMessage("Minimum quantity must be greater than zero.", true);
    return;
  }

  try {
    showMessage("Saving product…");
    if (selectedFile instanceof File && selectedFile.size) {
      const categoryName = catalog[productType.value].categories.find(
        (category) => String(category.id) === String(values.categoryId)
      ).category_name;
      const imageGroup = productType.value === "seasonal"
        ? values.productType.toLocaleLowerCase()
        : /premium/i.test(categoryName) ? "premium" : "fresh";
      values.imageUrl = await uploadProductImage(productType.value, imageGroup, selectedFile);
    }

    const saved = await saveCatalogProduct(productType.value, values, existing?.id);
    if (productType.value === "seasonal") {
      const monthNumbers = [...productForm.querySelectorAll('input[name="months"]:checked')]
        .map((input) => Number(input.value));
      await saveSeasonalMonths(saved.id, monthNumbers);
    }

    if (existing?.image_url && existing.image_url !== saved.image_url) {
      await removeProductImage(existing.image_url);
    }
    await loadCatalog();
    fillForm(catalog[productType.value].products.find(
      (product) => String(product.id) === String(saved.id)
    ) || null);
    showMessage("Product saved. Wholesale pages refresh from Supabase.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

deleteButton.addEventListener("click", async () => {
  const product = activeProduct();
  if (!product || !window.confirm(`Permanently remove ${product[typeData().nameColumn]}?`)) return;
  try {
    await deleteCatalogProduct(productType.value, product);
    await removeProductImage(product.image_url);
    await loadCatalog();
    fillForm(null);
    showMessage("Product deleted.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

retailExisting.addEventListener("change", () => fillRetailForm(activeRetailProduct()));
document.querySelector("#admin-retail-clear").addEventListener("click", () => fillRetailForm());

retailForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || currentUser.app_metadata?.role !== "admin") {
    showMessage("Administrator authentication is required.", true);
    return;
  }
  const form = new FormData(retailForm);
  const existing = activeRetailProduct();
  const category = retailCatalog.categories.find(
    (entry) => String(entry.id) === String(form.get("categoryId"))
  );
  const values = {
    name: String(form.get("name")),
    categoryId: form.get("categoryId"),
    description: String(form.get("description")),
    retailPrice: String(form.get("retailPrice")),
    wholesalePrice: String(form.get("wholesalePrice")),
    unit: String(form.get("unit")),
    imageUrl: String(form.get("imageUrl")),
    isAvailable: form.get("isAvailable") === "on"
  };
  if (!category) {
    showMessage("Choose an existing retail category.", true);
    return;
  }
  if ([values.retailPrice, values.wholesalePrice].some(
    (price) => !Number.isFinite(Number(price)) || Number(price) < 0
  )) {
    showMessage("Retail and wholesale prices must be non-negative numbers.", true);
    return;
  }

  try {
    const file = form.get("imageFile");
    if (file instanceof File && file.size) {
      const group = /premium/i.test(category.name) ? "premium" : "fresh";
      values.imageUrl = await uploadProductImage("retail", group, file);
    }
    const saved = await saveRetailProduct(values, existing?.id);
    if (existing?.image_url && existing.image_url !== values.imageUrl) {
      await removeProductImage(existing.image_url);
    }
    retailCatalog = await fetchAdminRetailCatalog();
    fillRetailForm(retailCatalog.products.find((product) => product.id === saved.id) || null);
    showMessage("Retail product and prices saved.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

retailDelete.addEventListener("click", async () => {
  const product = activeRetailProduct();
  if (!product || !window.confirm(`Permanently remove ${product.name}?`)) return;
  try {
    await deleteRetailProduct(product.id);
    await removeProductImage(product.image_url);
    retailCatalog = await fetchAdminRetailCatalog();
    fillRetailForm();
    showMessage("Retail product deleted.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector("#admin-refresh-orders").addEventListener("click", loadOrders);

supabase.auth.getSession().then(({ data, error }) => {
  if (error) showMessage(error.message, true);
  else setUser(data.session?.user || null);
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user?.id !== currentUser?.id) void setUser(session?.user || null);
});
