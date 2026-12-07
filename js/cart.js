/**
 * VYNÉL cart — localStorage + fly-to-cart animation + Paystack checkout
 */
(function () {
  const CART_KEY = "velora_cart_v1";

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    renderCart();
    updateBadge();
  }

  function parsePrice(price) {
    if (price == null || price === "") return 0;
    if (typeof price === "number") return price;
    const n = String(price).replace(/[^\d.]/g, "");
    return Number(n) || 0;
  }

  function formatNaira(n) {
    return "₦" + Math.round(n).toLocaleString("en-NG");
  }

  function addItem(product, qty = 1, sourceEl) {
    if (!product || !product.id) return;
    const amount = parsePrice(product.price);
    if (amount <= 0) {
      showToast("This piece has no price yet — please inquire.");
      return;
    }
    const items = loadCart();
    const existing = items.find((x) => x.id === product.id);
    if (existing) existing.qty += qty;
    else {
      items.push({
        id: product.id,
        name: product.name,
        image: product.image,
        price: product.price,
        amount,
        qty,
      });
    }
    saveCart(items);
    if (sourceEl) flyToCart(sourceEl);
    else showToast("Added to bag");
    openDrawer();
  }

  function removeItem(id) {
    saveCart(loadCart().filter((x) => x.id !== id));
  }

  function setQty(id, qty) {
    const items = loadCart();
    const item = items.find((x) => x.id === id);
    if (!item) return;
    item.qty = Math.max(1, qty);
    saveCart(items);
  }

  function cartTotal() {
    return loadCart().reduce((s, i) => s + i.amount * i.qty, 0);
  }

  function cartCount() {
    return loadCart().reduce((s, i) => s + i.qty, 0);
  }

  function updateBadge() {
    const badge = document.getElementById("cartBadge");
    const n = cartCount();
    if (badge) {
      badge.textContent = n > 0 ? String(n) : "";
      badge.style.display = n > 0 ? "flex" : "none";
    }
  }

  function renderCart() {
    const list = document.getElementById("cartList");
    const totalEl = document.getElementById("cartTotal");
    if (!list) return;
    const items = loadCart();
    if (!items.length) {
      list.innerHTML = '<p class="cart-empty">Your bag is empty.</p>';
    } else {
      list.innerHTML = items
        .map(
          (i) => `
        <div class="cart-line" data-id="${i.id}">
          <img src="${i.image}" alt="" />
          <div class="cart-line-info">
            <h4>${i.name}</h4>
            <p>${formatNaira(i.amount)}</p>
            <div class="cart-qty">
              <button type="button" data-minus="${i.id}" aria-label="Less">−</button>
              <span>${i.qty}</span>
              <button type="button" data-plus="${i.id}" aria-label="More">+</button>
            </div>
          </div>
          <button type="button" class="cart-remove" data-remove="${i.id}" aria-label="Remove">×</button>
        </div>`
        )
        .join("");
    }
    if (totalEl) totalEl.textContent = formatNaira(cartTotal());

    list.querySelectorAll("[data-minus]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-minus");
        const item = loadCart().find((x) => x.id === id);
        if (item && item.qty > 1) setQty(id, item.qty - 1);
        else removeItem(id);
      })
    );
    list.querySelectorAll("[data-plus]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-plus");
        const item = loadCart().find((x) => x.id === id);
        if (item) setQty(id, item.qty + 1);
      })
    );
    list.querySelectorAll("[data-remove]").forEach((b) =>
      b.addEventListener("click", () => removeItem(b.getAttribute("data-remove")))
    );
  }

  function openDrawer() {
    document.getElementById("cartDrawer")?.classList.add("open");
    document.getElementById("cartOverlay")?.classList.add("open");
    document.body.classList.add("cart-open");
    renderCart();
  }

  function closeDrawer() {
    document.getElementById("cartDrawer")?.classList.remove("open");
    document.getElementById("cartOverlay")?.classList.remove("open");
    document.body.classList.remove("cart-open");
  }

  function flyToCart(sourceEl) {
    const bag = document.getElementById("cartBtn");
    if (!sourceEl || !bag) {
      showToast("Added to bag");
      return;
    }
    const s = sourceEl.getBoundingClientRect();
    const t = bag.getBoundingClientRect();
    const ghost = document.createElement("div");
    ghost.className = "cart-fly";
    const img = sourceEl.querySelector("img");
    if (img) ghost.style.backgroundImage = `url(${img.src})`;
    else ghost.style.background = "#c9a962";
    ghost.style.left = s.left + s.width / 2 - 28 + "px";
    ghost.style.top = s.top + s.height / 2 - 28 + "px";
    document.body.appendChild(ghost);
    requestAnimationFrame(() => {
      ghost.style.transform = `translate(${t.left - s.left}px, ${t.top - s.top}px) scale(0.25)`;
      ghost.style.opacity = "0.3";
    });
    setTimeout(() => {
      ghost.remove();
      bag.classList.add("cart-bump");
      setTimeout(() => bag.classList.remove("cart-bump"), 400);
      showToast("Added to bag");
    }, 650);
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2800);
  }

  async function checkout() {
    const items = loadCart();
    if (!items.length) {
      showToast("Your bag is empty");
      return;
    }
    const email = document.getElementById("checkoutEmail")?.value?.trim();
    const name = document.getElementById("checkoutName")?.value?.trim();
    if (!email || !email.includes("@")) {
      showToast("Enter a valid email for checkout");
      return;
    }
    const amount = cartTotal();
    if (amount <= 0) {
      showToast("Cart total is zero");
      return;
    }
    const btn = document.getElementById("checkoutBtn");
    if (btn) btn.disabled = true;
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          amount,
          items: items.map((i) => ({
            id: i.id,
            name: i.name,
            qty: i.qty,
            amount: i.amount,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.authorization_url) {
        throw new Error(data.error || "Checkout failed");
      }
      window.location.href = data.authorization_url;
    } catch (err) {
      console.error(err);
      showToast(err.message || "Payment could not start. Try again.");
      if (btn) btn.disabled = false;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    updateBadge();
    renderCart();
    document.getElementById("cartBtn")?.addEventListener("click", openDrawer);
    document.getElementById("cartClose")?.addEventListener("click", closeDrawer);
    document.getElementById("cartOverlay")?.addEventListener("click", closeDrawer);
    document.getElementById("checkoutBtn")?.addEventListener("click", checkout);
  });

  window.VeloraCart = {
    addItem,
    removeItem,
    loadCart,
    openDrawer,
    closeDrawer,
    parsePrice,
  };
})();
