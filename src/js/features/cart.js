(() => {
  const STORAGE_KEY = 'edavarnya-cart';
  const state = window.SiteState;
  let items = [];
  let appliedPromo = null;

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function loadCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(stored) ? stored.filter((item) => item && item.id != null)
        .map((item) => ({
          id: String(item.id),
          quantity: Math.min(99, Math.max(1, Number(item.quantity) || 1)),
          title: String(item.title || 'Блюдо'),
          price: Math.max(0, Number(item.price) || 0)
        })) : [];
    } catch (error) {
      console.warn('[Едоварня] Не удалось восстановить корзину:', error);
      return [];
    }
  }

  function persistCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
    catch (error) { window.SiteUI.showToast('Не удалось сохранить корзину в этом браузере'); }
  }

  function getTotals() {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountAmount = appliedPromo ? Math.round(subtotal * appliedPromo.percent) / 100 : 0;
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const threshold = Number(state.settings.freeDeliveryThreshold ?? 1500);
    const deliveryPrice = Number(state.settings.deliveryCost ?? 199);
    const deliveryFee = afterDiscount >= threshold ? 0 : (afterDiscount > 0 ? deliveryPrice : 0);
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      deliveryFee,
      total: Math.round((afterDiscount + deliveryFee) * 100) / 100,
      afterDiscount
    };
  }

  function render() {
    const container = document.getElementById('cartItemsContainer');
    const footer = document.getElementById('cartFooter');
    const countNode = document.getElementById('headerCartCount');
    if (!container || !footer || !countNode) return;

    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    countNode.textContent = String(totalItems);

    if (!items.length) {
      container.innerHTML = '<div class="py-8 text-center text-sm text-ink-muted">Ваша корзина пуста 😔</div>';
      footer.style.display = 'none';
      return;
    }

    footer.style.display = 'block';
    container.innerHTML = items.map((item) => {
      const itemTotal = item.price * item.quantity;
      return `
        <div class="mb-4 flex items-center gap-4 border-b border-line pb-4 last:border-0">
          <div class="min-w-0 flex-1">
            <div class="mb-1 text-sm font-bold text-ink">${escapeHtml(item.title)}</div>
            <div class="text-sm font-extrabold text-brand-dark">${itemTotal.toLocaleString('ru-RU')} ₽</div>
          </div>
          <div class="flex items-center gap-2.5">
            <button class="grid h-8 w-8 place-items-center rounded-full bg-cream-200 text-lg font-bold text-ink transition hover:bg-brand-light" type="button" data-quantity-id="${escapeHtml(item.id)}" data-quantity-change="-1" aria-label="Уменьшить количество">−</button>
            <span class="w-5 text-center text-sm font-bold tabular-nums text-ink">${item.quantity}</span>
            <button class="grid h-8 w-8 place-items-center rounded-full bg-cream-200 text-lg font-bold text-ink transition hover:bg-brand-light" type="button" data-quantity-id="${escapeHtml(item.id)}" data-quantity-change="1" aria-label="Увеличить количество">+</button>
          </div>
        </div>`;
    }).join('');

    const totals = getTotals();
    let summary = `<div class="mb-2 flex items-center justify-between gap-3 text-sm text-ink-muted"><span>Товары (${totalItems}):</span><span class="font-semibold text-ink">${totals.subtotal.toLocaleString('ru-RU')} ₽</span></div>`;
    if (totals.discountAmount > 0) {
      summary += `<div class="mb-2 flex items-center justify-between gap-3 text-sm font-bold text-success"><span>Скидка (${escapeHtml(appliedPromo.code)}):</span><span>−${totals.discountAmount.toLocaleString('ru-RU')} ₽</span></div>`;
    }
    summary += `<div class="mb-2 flex items-center justify-between gap-3 text-sm text-ink-muted"><span>Доставка:</span><span class="font-semibold text-ink">${totals.deliveryFee === 0 ? 'Бесплатно' : `${totals.deliveryFee.toLocaleString('ru-RU')} ₽`}</span></div>`;

    const freeThreshold = Number(state.settings.freeDeliveryThreshold ?? 1500);
    if (totals.afterDiscount < freeThreshold) {
      const left = Math.max(0, freeThreshold - totals.afterDiscount);
      const progress = freeThreshold > 0 ? Math.max(0, Math.min(100, totals.afterDiscount / freeThreshold * 100)) : 100;
      summary += `<div class="my-3 rounded-xl bg-brand-light/60 p-3 text-xs leading-5 text-brand-dark"><p class="mb-2">Добавьте ещё <strong>${left.toLocaleString('ru-RU')} ₽</strong> для бесплатной доставки</p><div class="h-2 overflow-hidden rounded-full bg-brand/15"><span class="block h-full rounded-full bg-gradient-to-r from-brand to-gold transition-[width] duration-300" style="width:${progress}%"></span></div></div>`;
    } else {
      summary += '<div class="my-3 rounded-xl bg-success/10 px-3 py-2.5 text-center text-xs font-bold text-success">🎉 Бесплатная доставка активирована!</div>';
    }
    summary += `<div class="mb-4 mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-lg font-extrabold text-brand-dark"><span>Итого:</span><span>${totals.total.toLocaleString('ru-RU')} ₽</span></div>`;
    summary += `<div class="flex flex-wrap gap-2 border-t border-dashed border-line pt-4"><input class="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" type="text" id="promoInput" placeholder="Промокод" aria-label="Промокод" value="${appliedPromo ? escapeHtml(appliedPromo.code) : ''}"><button class="rounded-lg bg-ink px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark" type="button" id="applyPromoBtn">Применить</button></div>`;

    const summaryNode = document.getElementById('cartSummary');
    if (summaryNode) summaryNode.innerHTML = summary;

    const minOrder = Number(state.settings.minOrderAmount ?? 500);
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
      const canCheckout = totals.afterDiscount >= minOrder;
      checkoutBtn.disabled = !canCheckout;
      checkoutBtn.textContent = canCheckout ? 'Оформить заказ' : `Минимум ${minOrder.toLocaleString('ru-RU')} ₽ за товары`;
    }
  }

  function syncMenu(menuData) {
    const products = new Map((menuData || []).map((product) => [String(product.id), product]));
    let removedCount = 0;
    items = items.filter((item) => {
      const product = products.get(item.id);
      if (!product || product.isAvailable === false) {
        removedCount += 1;
        return false;
      }
      item.title = String(product.title || item.title);
      item.price = Math.max(0, Number(product.price) || 0);
      return true;
    });
    persistCart();
    render();
    if (removedCount > 0) window.SiteUI.showToast('Недоступные блюда удалены из корзины');
  }

  function add(id) {
    const product = (state.menuData || []).find((item) => String(item.id) === String(id));
    if (!product || product.isAvailable === false) return;
    const existing = items.find((item) => item.id === String(id));
    if (existing) {
      if (existing.quantity >= 99) return window.SiteUI.showToast('Максимум 99 штук одного блюда.');
      existing.quantity += 1;
    } else {
      items.push({ id: String(product.id), quantity: 1, title: String(product.title), price: Number(product.price) });
    }
    persistCart();
    render();
    window.SiteUI.showToast('Товар добавлен в корзину');
  }

  function updateQuantity(id, change) {
    const item = items.find((entry) => entry.id === String(id));
    if (!item) return;
    item.quantity += Number(change);
    if (item.quantity <= 0) items = items.filter((entry) => entry.id !== String(id));
    if (item.quantity > 99) item.quantity = 99;
    persistCart();
    render();
  }

  function clear() {
    items = [];
    appliedPromo = null;
    persistCart();
    render();
  }

  async function applyPromoCode() {
    const input = document.getElementById('promoInput');
    if (!input) return;
    const code = input.value.trim().toUpperCase();
    if (!code) {
      appliedPromo = null;
      render();
      return;
    }
    const promoData = await window.DBService.checkPromocode(code);
    if (promoData) {
      appliedPromo = { code, percent: promoData.discountPercent };
      window.SiteUI.showToast(`Промокод ${code} применён`);
    } else {
      appliedPromo = null;
      window.SiteUI.showToast('Промокод неверный или неактивный');
    }
    render();
  }

  function init() {
    items = loadCart();
    const openButton = document.getElementById('openCartBtn');
    const closeButton = document.getElementById('closeCartBtn');
    const modal = document.getElementById('cartModal');
    if (openButton) openButton.addEventListener('click', () => window.SiteUI.toggleModal('cartModal', true));
    if (closeButton) closeButton.addEventListener('click', () => window.SiteUI.toggleModal('cartModal', false));
    if (modal) modal.addEventListener('click', (event) => {
      if (event.target === modal) window.SiteUI.toggleModal('cartModal', false);
    });

    const container = document.getElementById('cartItemsContainer');
    if (container) container.addEventListener('click', (event) => {
      const quantityButton = event.target.closest('[data-quantity-id]');
      if (!quantityButton) return;
      updateQuantity(quantityButton.dataset.quantityId, Number(quantityButton.dataset.quantityChange));
    });

    const footer = document.getElementById('cartFooter');
    if (footer) footer.addEventListener('click', (event) => {
      if (event.target.closest('#applyPromoBtn')) applyPromoCode();
    });
    render();
  }

  window.Cart = {
    init,
    add,
    updateQuantity,
    clear,
    render,
    syncMenu,
    getItems: () => items.map((item) => ({ ...item })),
    getTotals,
    getPromoCode: () => appliedPromo?.code || null
  };
})();
