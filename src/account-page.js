import { supabase } from "./supabase.js";

const authPanel = document.querySelector("#account-auth-panel");
const ordersPanel = document.querySelector("#account-orders-panel");
const authForm = document.querySelector("#account-auth-form");
const authButton = document.querySelector("#account-auth-submit");
const message = document.querySelector("#account-message");
const ordersElement = document.querySelector("#account-orders");
let mode = "signin";

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("is-error", isError);
}

function renderOrders(orders) {
  ordersElement.replaceChildren();
  if (!orders.length) {
    const empty = document.createElement("p");
    empty.textContent = "No orders yet.";
    ordersElement.append(empty);
    return;
  }
  orders.forEach((order) => {
    const card = document.createElement("article");
    card.className = "admin-order-card";
    const details = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = `Order ${order.id.slice(0, 8)} · ${order.status}`;
    details.append(heading);
    [
      `Placed: ${new Date(order.created_at).toLocaleString()}`,
      `Delivery: ${order.delivery_name} · ${order.delivery_phone}`,
      `Address: ${order.delivery_address}`,
      `Total: ₹${Number(order.total).toLocaleString("en-IN")}`
    ].forEach((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      details.append(paragraph);
    });
    const lines = document.createElement("div");
    lines.className = "admin-order-items";
    (order.wholesale_order_items || []).forEach((item) => {
      const line = document.createElement("p");
      line.textContent = `${item.product_name}: ${item.quantity} ${item.unit} × ₹${item.unit_price} = ₹${item.line_total}`;
      lines.append(line);
    });
    card.append(details, lines);
    ordersElement.append(card);
  });
}

async function loadCustomer(user) {
  if (!user) {
    authPanel.hidden = false;
    ordersPanel.hidden = true;
    return;
  }
  authPanel.hidden = true;
  ordersPanel.hidden = false;
  document.querySelector("#account-email").textContent = user.email || "Your account";
  const { data, error } = await supabase.from("wholesale_orders")
    .select("id,delivery_name,delivery_phone,delivery_address,total,status,created_at,wholesale_order_items(id,product_name,quantity,unit,unit_price,line_total)")
    .order("created_at", { ascending: false });
  if (error) showMessage(`Could not load your order history: ${error.message}`, true);
  else renderOrders(data || []);
}

document.querySelectorAll("[data-account-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    mode = button.dataset.accountMode;
    document.querySelectorAll("[data-account-mode]").forEach((tab) =>
      tab.classList.toggle("is-active", tab === button));
    authButton.textContent = mode === "signin" ? "Sign in" : "Create account";
    authForm.elements.password.autocomplete = mode === "signin" ? "current-password" : "new-password";
    authForm.elements.password.minLength = mode === "signin" ? 1 : 8;
  });
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(authForm);
  const credentials = {
    email: String(form.get("email")).trim(),
    password: String(form.get("password"))
  };
  if (mode === "signup" && credentials.password.length < 8) {
    showMessage("Use a password with at least 8 characters.", true);
    return;
  }
  const result = mode === "signin"
    ? await supabase.auth.signInWithPassword(credentials)
    : await supabase.auth.signUp(credentials);
  if (result.error) {
    showMessage(result.error.message, true);
    return;
  }
  if (mode === "signup" && !result.data.session) {
    showMessage("Account created. Check your email to confirm the address, then sign in.");
    return;
  }
  showMessage("");
  await loadCustomer(result.data.user);
  if (window.location.search.includes("return=wholesale")) {
    window.location.href = "wholesale.html";
  }
});

document.querySelector("#account-signout").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showMessage(error.message, true);
  else await loadCustomer(null);
});

supabase.auth.getSession().then(({ data, error }) => {
  if (error) showMessage(error.message, true);
  else void loadCustomer(data.session?.user || null);
});

supabase.auth.onAuthStateChange((_event, session) => {
  void loadCustomer(session?.user || null);
});
