// cart.js
(function () {
  const STORAGE_KEY = "doubletakeCart";

  // ---------- Helpers ----------

  function getCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed;
    } catch (e) {
      console.error("Error reading cart:", e);
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    updateCartCount(cart);
  }

  function formatMoney(amount) {
    return `$${amount.toFixed(2)}`;
  }

  function updateCartCount(cartOverride) {
    const cart = cartOverride || getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = count > 0 ? `(${count})` : "";
    });
  }

  // ---------- PDP: Add to Cart ----------

  function initAddToCart() {
    const addButton = document.querySelector("[data-add-to-cart]");
    if (!addButton) return; // Not on a PDP

    addButton.addEventListener("click", () => {
      const productSummary = document.querySelector(".product-summary") || document;
      const titleEl =
        productSummary.querySelector("#product-title") ||
        productSummary.querySelector(".product-title");
      const priceEl = productSummary.querySelector(".price");
      const sizeInput = productSummary.querySelector(
        '.sizes input[name="size"]:checked'
      );
      const qtySelect = productSummary.querySelector('select[name="quantity"]');

      const name = titleEl ? titleEl.textContent.trim() : "Jacket";
      const price = priceEl
        ? parseFloat(priceEl.textContent.replace(/[^0-9.]/g, "")) || 0
        : 0;

      let size = "N/A";
      if (sizeInput) {
        const label = productSummary.querySelector(
          `label[for="${sizeInput.id}"]`
        );
        if (label) size = label.textContent.trim();
      }

      const quantity = qtySelect ? parseInt(qtySelect.value, 10) || 1 : 1;

      if (!name || !price) {
        console.warn("Missing product name or price; cannot add to cart.");
        return;
      }

      const id = `${name}__${size}`; // simple line-item ID

      const cart = getCart();
      const existing = cart.find((item) => item.id === id);

      if (existing) {
        existing.quantity += quantity;
      } else {
        cart.push({
          id,
          name,
          size,
          price,
          quantity,
        });
      }

      saveCart(cart);

      // Optional: small visual feedback (no alert)
      addButton.textContent = "Added";
      setTimeout(() => {
        addButton.textContent = "Add to Cart";
      }, 1000);
    });
  }

  // ---------- Cart Page Rendering ----------

  function renderCart() {
    const cartSection = document.querySelector("[data-cart]");
    if (!cartSection) return; // Not on cart.html

    const emptyState = cartSection.querySelector("[data-cart-empty]");
    const hasItemsCard = cartSection.querySelector("[data-cart-has-items]");
    const tbody = cartSection.querySelector("[data-cart-items]");
    const subtotalEl = cartSection.querySelector("[data-cart-subtotal]");
    const clearBtn = cartSection.querySelector("[data-cart-clear]");
    const checkoutBtn = cartSection.querySelector("[data-cart-checkout]");

    const cart = getCart();

    if (!tbody || !subtotalEl || !emptyState || !hasItemsCard) return;

    if (!cart.length) {
      // Empty cart
      emptyState.style.display = "block";
      hasItemsCard.style.display = "none";
      subtotalEl.textContent = formatMoney(0);
      updateCartCount(cart);
      return;
    }

    // Has items
    emptyState.style.display = "none";
    hasItemsCard.style.display = "block";

    tbody.innerHTML = "";
    let subtotal = 0;

    cart.forEach((item) => {
      const lineTotal = item.price * item.quantity;
      subtotal += lineTotal;

      const tr = document.createElement("tr");
      tr.setAttribute("data-cart-row", item.id);
      tr.innerHTML = `
        <td>${item.name}</td>
        <td>${item.size || ""}</td>
        <td>${formatMoney(item.price)}</td>
        <td>
          <input 
            type="number" 
            min="1" 
            value="${item.quantity}" 
            class="cart-qty-input"
            data-cart-qty
            data-id="${item.id}"
          />
        </td>
        <td>${formatMoney(lineTotal)}</td>
        <td>
          <button 
            type="button" 
            class="cart-remove" 
            data-cart-remove 
            data-id="${item.id}"
          >
            Remove
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    subtotalEl.textContent = formatMoney(subtotal);
    updateCartCount(cart);

    // Quantity change + remove via event delegation
    tbody.addEventListener("input", (e) => {
      if (e.target.matches("[data-cart-qty]")) {
        const id = e.target.getAttribute("data-id");
        const newQty = parseInt(e.target.value, 10);

        const cart = getCart();
        const item = cart.find((line) => line.id === id);
        if (!item) return;

        if (!newQty || newQty <= 0) {
          // Remove item if qty set to 0 or invalid
          const filtered = cart.filter((line) => line.id !== id);
          saveCart(filtered);
        } else {
          item.quantity = newQty;
          saveCart(cart);
        }
        renderCart();
      }
    });

    tbody.addEventListener("click", (e) => {
      if (e.target.matches("[data-cart-remove]")) {
        const id = e.target.getAttribute("data-id");
        const cart = getCart().filter((line) => line.id !== id);
        saveCart(cart);
        renderCart();
      }
    });

    if (clearBtn) {
      clearBtn.onclick = () => {
        localStorage.removeItem(STORAGE_KEY);
        renderCart();
      };
    }

    // Checkout button is just a link to checkout.html right now;
    // no extra JS needed to navigate, totals can be recalculated there.
    if (checkoutBtn && checkoutBtn.tagName === "BUTTON") {
      checkoutBtn.addEventListener("click", () => {
        window.location.href = "checkout.html";
      });
    }
  }

  // ---------- Init on every page ----------

  document.addEventListener("DOMContentLoaded", () => {
    updateCartCount();
    initAddToCart();
    renderCart();
  });
})();
