const products = [
  { id: "apples", name: "Apples", category: "fruits", image: "1560806887-1e4cd0b6cbd6", quality: "premium", seasonal: false },
  { id: "bananas", name: "Bananas", category: "fruits", image: "1571771894821-ce9b6c11b08e", quality: "fresh", seasonal: false },
  { id: "oranges", name: "Oranges", category: "fruits", image: "1547514701-42782101795e", quality: "fresh", seasonal: true },
  { id: "grapes", name: "Grapes", category: "fruits", image: "1515586000433-45406d8e6662", quality: "premium", seasonal: true },
  { id: "pomegranates", name: "Pomegranates", category: "fruits", image: "1611080626919-7cf5a9dbab5b", quality: "premium", seasonal: true },
  { id: "mangoes", name: "Mangoes", category: "fruits", image: "1553279768-865429fa0078", quality: "premium", seasonal: true },
  { id: "tomatoes", name: "Tomatoes", category: "vegetables", image: "1546094096-0df4bcaaa337", quality: "fresh", seasonal: false },
  { id: "potatoes", name: "Potatoes", category: "vegetables", image: "1518977676601-b53f82aba655", quality: "fresh", seasonal: false },
  { id: "onions", name: "Onions", category: "vegetables", image: "1508747703725-719777637510", quality: "fresh", seasonal: false },
  { id: "green-chillies", name: "Green Chillies", category: "vegetables", image: "1589927986089-35812388d1f4", quality: "premium", seasonal: false },
  { id: "capsicum", name: "Capsicum", category: "vegetables", image: "1563565375-f3fdfdbefa83", quality: "fresh", seasonal: true },
  { id: "carrots", name: "Carrots", category: "vegetables", image: "1445282768818-728615cc910a", quality: "fresh", seasonal: false },
  { id: "avocados", name: "Avocados", category: "fruits", image: "1523049673857-eb18f1d7b578", quality: "premium", seasonal: false },
  { id: "lemons", name: "Lemons", category: "fruits", image: "1590502593747-42a996133562", quality: "fresh", seasonal: true },
  { id: "strawberries", name: "Strawberries", category: "fruits", image: "1464965911861-746a04b4bca6", quality: "premium", seasonal: true },
  { id: "pineapples", name: "Pineapples", category: "fruits", image: "1550258987-190a2d41a8ba", quality: "fresh", seasonal: false },
  { id: "watermelons", name: "Watermelons", category: "fruits", image: "1563114773-84221bd62daa", quality: "fresh", seasonal: true },
  { id: "kiwis", name: "Kiwis", category: "fruits", image: "1585059895524-72359e06133a", quality: "premium", seasonal: false },
  { id: "guavas", name: "Guavas", category: "fruits", image: "1490474418585-ba9bad8fd0ea", quality: "fresh", seasonal: true },
  { id: "peaches", name: "Peaches", category: "fruits", image: "1514756331096-242fdeb70d4a", quality: "premium", seasonal: true },
  { id: "blueberries", name: "Blueberries", category: "fruits", image: "1528825871115-3581a5387919", quality: "premium", seasonal: true },
  { id: "papayas", name: "Papayas", category: "fruits", image: "1610832958506-aa56368176cf", quality: "fresh", seasonal: false },
  { id: "plums", name: "Plums", category: "fruits", image: "1619566636858-adf3ef46400b", quality: "fresh", seasonal: true },
  { id: "coconuts", name: "Coconuts", category: "fruits", image: "1471193945509-9ad0617afabf", quality: "premium", seasonal: false },
  { id: "cherries", name: "Cherries", category: "fruits", image: "1557844352-761f2565b576", quality: "premium", seasonal: true },
  { id: "dragon-fruit", name: "Dragon Fruit", category: "fruits", image: "1596591606975-97ee5cef3a1e", quality: "premium", seasonal: true },
  { id: "apricots", name: "Apricots", category: "fruits", image: "1587049352851-8d4e89133924", quality: "fresh", seasonal: true },
  { id: "sweet-limes", name: "Sweet Limes", category: "fruits", image: "1490645935967-10de6ba17061", quality: "fresh", seasonal: false },
  { id: "pears", name: "Pears", category: "fruits", image: "1488459716781-31db52582fe9", quality: "fresh", seasonal: true },
  { id: "jackfruit", name: "Jackfruit", category: "fruits", image: "1559181567-c3190ca9959b", quality: "premium", seasonal: true },
  { id: "broccoli", name: "Broccoli", category: "vegetables", image: "1459411621453-7b03977f4bfc", quality: "premium", seasonal: false },
  { id: "cucumbers", name: "Cucumbers", category: "vegetables", image: "1604977042946-1eecc30f269e", quality: "fresh", seasonal: false },
  { id: "lettuce", name: "Lettuce", category: "vegetables", image: "1622206151226-18ca2c9ab4a1", quality: "fresh", seasonal: true },
  { id: "zucchini", name: "Zucchini", category: "vegetables", image: "1563252722-6434563a985d", quality: "fresh", seasonal: true },
  { id: "corn", name: "Sweet Corn", category: "vegetables", image: "1551754655-cd27e38d2076", quality: "fresh", seasonal: true },
  { id: "garlic", name: "Garlic", category: "vegetables", image: "1615485290382-441e4d049cb5", quality: "premium", seasonal: false },
  { id: "mushrooms", name: "Mushrooms", category: "vegetables", image: "1504545102780-26774c1bb073", quality: "premium", seasonal: true },
  { id: "spinach", name: "Spinach", category: "vegetables", image: "1540420773420-3366772f4999", quality: "fresh", seasonal: false },
  { id: "kale", name: "Kale", category: "vegetables", image: "1512621776951-a57141f2eefd", quality: "premium", seasonal: true },
  { id: "cabbage", name: "Cabbage", category: "vegetables", image: "1566385101042-1a0aa0c1268c", quality: "fresh", seasonal: false },
  { id: "green-peas", name: "Green Peas", category: "vegetables", image: "1501004318641-b39e6451bec6", quality: "fresh", seasonal: true },
  { id: "radishes", name: "Radishes", category: "vegetables", image: "1593113598332-cd288d649433", quality: "fresh", seasonal: true },
  { id: "pumpkins", name: "Pumpkins", category: "vegetables", image: "1530836369250-ef72a3f5cda8", quality: "premium", seasonal: true },
  { id: "sweet-potatoes", name: "Sweet Potatoes", category: "vegetables", image: "1506976785307-8732e854ad03", quality: "fresh", seasonal: false },
  { id: "cauliflower", name: "Cauliflower", category: "vegetables", image: "1498579397066-22750a3cb424", quality: "fresh", seasonal: true },
  { id: "eggplant", name: "Eggplant", category: "vegetables", image: "1518843875459-f738682238a6", quality: "premium", seasonal: true },
  { id: "seasonal-fruit-crate", name: "Seasonal Fruit Crate", category: "seasonal", image: "1542838132-92c53300491e", quality: "premium", seasonal: true },
  { id: "harvest-vegetable-box", name: "Harvest Vegetable Box", category: "seasonal", image: "1543168256-418811576931", quality: "fresh", seasonal: true }
].map((product, index) => ({
  ...product,
  priceStatus: "request",
  popularity: 48 - index,
  latest: index
}));

const pageSize = 12;
const productGrid = document.querySelector("#wholesale-product-grid");
const resultCount = document.querySelector("#result-count");
const pagination = document.querySelector("#pagination");
const emptyProducts = document.querySelector("#empty-products");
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
const selectedInquiries = new Map();
let activeCategory = "all";
let currentPage = 1;
let toastTimer;

const productImageUrl = (imageId, width = 560, height = 400) =>
  `https://images.unsplash.com/photo-${imageId}?auto=format&fit=crop&w=${width}&h=${height}&q=84`;

const getFilteredProducts = () => {
  const search = searchInput.value.trim().toLocaleLowerCase();
  const qualities = [...document.querySelectorAll('input[name="quality"]:checked')].map((input) => input.value);
  const priceStatuses = [...document.querySelectorAll('input[name="price-status"]:checked')].map((input) => input.value);

  const filtered = products.filter((product) => {
    const matchesCategory = activeCategory === "all"
      || product.category === activeCategory
      || (activeCategory === "seasonal" && product.seasonal);
    const matchesQuality = qualities.length === 0 || qualities.includes(product.quality);
    const matchesPrice = priceStatuses.length === 0 || priceStatuses.includes(product.priceStatus);
    const matchesSearch = !search || product.name.toLocaleLowerCase().includes(search);
    return matchesCategory && matchesQuality && matchesPrice && matchesSearch;
  });

  const sortBy = sortSelect.value;
  if (sortBy === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sortBy === "name-desc") filtered.sort((a, b) => b.name.localeCompare(a.name));
  if (sortBy === "latest") filtered.sort((a, b) => b.latest - a.latest);
  if (sortBy === "popular") filtered.sort((a, b) => b.popularity - a.popularity);
  return filtered;
};

const updateInquiryCount = () => {
  const count = [...selectedInquiries.values()].reduce((total, quantity) => total + quantity, 0);
  inquiryCount.textContent = String(count);
  inquiryTrigger.setAttribute("aria-label", `Review inquiry list, ${count} items`);
  sendInquiryButton.disabled = selectedInquiries.size === 0;
};

const renderProducts = () => {
  const filteredProducts = getFilteredProducts();
  const pageCount = Math.ceil(filteredProducts.length / pageSize);
  currentPage = Math.min(Math.max(currentPage, 1), Math.max(pageCount, 1));
  const start = (currentPage - 1) * pageSize;
  const visibleProducts = filteredProducts.slice(start, start + pageSize);

  resultCount.textContent = filteredProducts.length
    ? `Showing ${start + 1}–${start + visibleProducts.length} of ${filteredProducts.length} products`
    : "Showing 0 of 0 products";
  productGrid.replaceChildren();
  emptyProducts.hidden = filteredProducts.length !== 0;
  productGrid.hidden = filteredProducts.length === 0;

  visibleProducts.forEach((product) => {
    const card = document.createElement("article");
    const isAdded = selectedInquiries.has(product.id);
    card.className = "wholesale-product-card";
    card.innerHTML = `
      <div class="product-image-wrap">
        <img src="${productImageUrl(product.image)}" alt="Fresh ${product.name.toLocaleLowerCase()}" loading="lazy" decoding="async">
        <span class="quality-tag">${product.quality === "premium" ? "PREMIUM" : "FRESH"}</span>
      </div>
      <div class="product-card-copy">
        <h3>${product.name}</h3>
        <p class="request-price">On Request</p>
        <button class="add-inquiry-button${isAdded ? " is-added" : ""}" type="button" data-add-inquiry="${product.id}"
          aria-label="${isAdded ? "Add another " : "Add "}${product.name} to inquiry">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5h2l2 10h9l2-7H8"></path><circle cx="10" cy="19" r="1"></circle><circle cx="18" cy="19" r="1"></circle>
            <path d="M13 4v5m-2.5-2.5h5"></path>
          </svg>
          ${isAdded ? "Added" : "Add Inquiry"}
        </button>
      </div>`;
    productGrid.append(card);
  });

  renderPagination(filteredProducts.length);
};

const renderPagination = (totalItems) => {
  const pageCount = Math.ceil(totalItems / pageSize);
  pagination.replaceChildren();
  if (pageCount <= 1) {
    pagination.hidden = true;
    return;
  }
  pagination.hidden = false;

  const addPageButton = (label, page, options = {}) => {
    const button = document.createElement("button");
    button.className = `page-button${options.arrow ? " page-arrow" : ""}${page === currentPage ? " is-current" : ""}`;
    button.type = "button";
    button.textContent = label;
    button.disabled = Boolean(options.disabled);
    button.setAttribute("aria-label", options.label || `Page ${page}`);
    if (page === currentPage) button.setAttribute("aria-current", "page");
    button.dataset.page = String(page);
    pagination.append(button);
  };

  if (currentPage > 1) addPageButton("‹", currentPage - 1, { arrow: true, label: "Previous page" });
  let firstPage = 1;
  let lastPage = Math.min(3, pageCount);
  if (currentPage > 3) {
    firstPage = currentPage - 2;
    lastPage = currentPage;
  }
  for (let page = firstPage; page <= lastPage; page += 1) {
    addPageButton(String(page), page);
  }
  if (currentPage < pageCount) {
    addPageButton("›", currentPage + 1, { arrow: true, label: "Next page" });
  }
};

const renderInquiryItems = () => {
  inquiryItemsElement.replaceChildren();
  inquiryEmpty.hidden = selectedInquiries.size > 0;

  selectedInquiries.forEach((quantity, productId) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    const row = document.createElement("article");
    row.className = "inquiry-row";
    row.innerHTML = `
      <img src="${productImageUrl(product.image, 140, 110)}" alt="" loading="lazy">
      <div><h3>${product.name}</h3><p>Price: On Request</p></div>
      <label class="inquiry-quantity">Quantity
        <input type="number" min="1" step="1" value="${quantity}" inputmode="numeric" data-inquiry-quantity="${product.id}">
      </label>
      <button class="remove-inquiry-item" type="button" data-remove-inquiry="${product.id}" aria-label="Remove ${product.name}">×</button>`;
    inquiryItemsElement.append(row);
  });

  updateInquiryCount();
};

const announceAddedProduct = (name, quantity) => {
  toast.textContent = `${name} added to your inquiry${quantity > 1 ? ` · quantity ${quantity}` : ""}.`;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
};

const resetListing = () => {
  currentPage = 1;
  renderProducts();
};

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

document.querySelectorAll('input[name="quality"], input[name="price-status"]').forEach((input) => {
  input.addEventListener("change", resetListing);
});
sortSelect.addEventListener("change", resetListing);

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add-inquiry]");
  if (!button) return;
  const product = products.find((item) => item.id === button.dataset.addInquiry);
  if (!product) return;
  const newQuantity = (selectedInquiries.get(product.id) || 0) + 1;
  selectedInquiries.set(product.id, newQuantity);
  renderProducts();
  renderInquiryItems();
  announceAddedProduct(product.name, newQuantity);
});

pagination.addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (!button || button.disabled) return;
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
  const quantity = Math.max(1, Math.floor(Number(input.value) || 1));
  selectedInquiries.set(input.dataset.inquiryQuantity, quantity);
  renderInquiryItems();
});
inquiryItemsElement.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-inquiry]");
  if (!button) return;
  selectedInquiries.delete(button.dataset.removeInquiry);
  renderProducts();
  renderInquiryItems();
});

document.querySelector("#inquiry-submit-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (selectedInquiries.size === 0) return;
  const formData = new FormData(event.currentTarget);
  const contactName = String(formData.get("contact-name")).trim();
  const contactEmail = String(formData.get("contact-email")).trim();
  const lines = [...selectedInquiries.entries()].map(([productId, quantity]) => {
    const product = products.find((item) => item.id === productId);
    return `${product.name} — quantity: ${quantity} — price: on request`;
  });
  const subject = encodeURIComponent("FRUVEGO wholesale produce inquiry");
  const body = encodeURIComponent(
    `Business/contact name: ${contactName}\nEmail: ${contactEmail}\n\nRequested produce:\n${lines.join("\n")}`
  );
  inquiryNote.textContent = "Your email app will open with the inquiry ready to send.";
  window.location.href = `mailto:wholesale@fruvego.com?subject=${subject}&body=${body}`;
});

renderProducts();
renderInquiryItems();
