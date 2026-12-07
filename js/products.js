/**
 * VYNÉL product catalog
 * Defaults ship with the site. Admin dashboard can override via localStorage.
 */
(function () {
  const STORAGE_KEY = "velora_products_v3";
  const SETTINGS_KEY = "velora_settings_v1";

  // General category previews only — no prices.
  // Client adds real stock, variants and prices in the admin dashboard.
  const DEFAULT_PRODUCTS = [
    {
      id: "cat-wigs",
      category: "wigs",
      name: "Wigs & Units",
      tag: "Wigs",
      blurb: "Premium textures · Full units · Display pieces",
      image: "images/cat-wig.jpg",
      price: "",
      stock: 0,
      active: true,
    },
    {
      id: "cat-bags",
      category: "bags",
      name: "Bags",
      tag: "Bags",
      blurb: "Structured silhouettes · Everyday luxury",
      image: "images/cat-bag.jpg",
      price: "",
      stock: 0,
      active: true,
    },
    {
      id: "cat-beauty",
      category: "beauty",
      name: "Beauty",
      tag: "Beauty",
      blurb: "Care · Finish · Essentials",
      image: "images/cat-beauty.jpg",
      price: "",
      stock: 0,
      active: true,
    },
    {
      id: "cat-perfume",
      category: "perfume",
      name: "Perfume",
      tag: "Perfume",
      blurb: "Signature scents · Lasting presence",
      image: "images/cat-perfume.jpg",
      price: "",
      stock: 0,
      active: true,
    },
  ];

  function loadProducts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return DEFAULT_PRODUCTS.map((p) => ({ ...p }));
  }

  function saveProducts(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function renderGallery(filter) {
    const row = document.getElementById("galleryRow");
    if (!row) return;
    const all = loadProducts().filter((p) => p.active !== false);
    const list =
      !filter || filter === "all"
        ? all
        : all.filter((p) => p.category === filter);
    row.innerHTML = list
      .map((p) => {
        const hasPrice =
          p.price &&
          String(p.price).trim() &&
          window.VeloraCart &&
          window.VeloraCart.parsePrice(p.price) > 0;
        return `
      <article class="card" data-id="${p.id}" data-cat="${p.category}">
        <div class="card-img"><img src="${p.image}" alt="${p.name}" loading="lazy" /></div>
        <div class="card-info">
          <span>${p.tag || p.category}</span>
          <h3>${p.name}</h3>
          <p>${p.blurb || ""}</p>
          ${hasPrice ? `<p class="card-price">${p.price}</p>` : ""}
          ${hasPrice ? `<button type="button" class="card-add" data-add="${p.id}">Add to bag</button>` : ""}
        </div>
      </article>`;
      })
      .join("");

    row.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-add]")) return;
        const id = card.dataset.id;
        const prod = loadProducts().find((x) => x.id === id);
        if (prod && window.openProductModal) window.openProductModal(prod);
      });
    });
    row.querySelectorAll("[data-add]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.getAttribute("data-add");
        const prod = loadProducts().find((x) => x.id === id);
        if (prod && window.VeloraCart) {
          window.VeloraCart.addItem(
            prod,
            1,
            btn.closest(".card")?.querySelector(".card-img") || btn
          );
        }
      });
    });
  }

  function bindTabs() {
    document.querySelectorAll(".cat-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".cat-tab")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderGallery(btn.dataset.cat);
      });
    });
  }

  window.VeloraProducts = {
    loadProducts,
    saveProducts,
    renderGallery,
    DEFAULT_PRODUCTS,
    STORAGE_KEY,
  };

  document.addEventListener("DOMContentLoaded", () => {
    bindTabs();
    renderGallery("all");
  });
})();
