(() => {
  const state = window.SiteState;

  function setActiveNavigation() {
    const page = document.body.dataset.page || 'home';
    document.querySelectorAll('[data-nav]').forEach((link) => {
      if (link.dataset.nav === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function updateCurrentYear() {
    const year = document.getElementById('currentYear');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function updateSettingsOnPage() {
    const formatRubles = (value) => `${Number(value || 0).toLocaleString('ru-RU')} ₽`;
    document.querySelectorAll('[data-setting="deliveryCost"]').forEach((node) => {
      node.textContent = formatRubles(state.settings.deliveryCost);
    });
    document.querySelectorAll('[data-setting="freeDeliveryThreshold"]').forEach((node) => {
      node.textContent = formatRubles(state.settings.freeDeliveryThreshold);
    });
    document.querySelectorAll('[data-setting="minOrderAmount"]').forEach((node) => {
      node.textContent = formatRubles(state.settings.minOrderAmount);
    });
  }

  function showMenuError(error) {
    state.menuLoadError = error || new Error('Menu is unavailable');
    const grid = document.getElementById('menuGrid') || document.getElementById('featuredMenuGrid');
    if (grid) {
      grid.innerHTML = '<div class="empty-state"><span class="mb-2 text-4xl" aria-hidden="true">⚠️</span><h3 class="mb-1 text-lg font-bold text-ink">Не удалось загрузить меню</h3><p>Проверьте настройки Firebase, подключение к интернету и правила Firestore.</p></div>';
    }
  }

  async function loadPageData() {
    if (!window.DBService || !window.db || !window.firebase) {
      showMenuError(new Error('Firebase is not initialized'));
      return;
    }

    try {
      state.settings = await window.DBService.getSettings();
      updateSettingsOnPage();
      window.Cart.render();
    } catch (error) {
      console.warn('[Едоварня] Настройки недоступны:', error);
      updateSettingsOnPage();
    }

    const needsMenu = Boolean(document.getElementById('menuGrid') || document.getElementById('featuredMenuGrid'));
    const needsReviews = Boolean(document.getElementById('reviewsGrid'));

    if (needsMenu) {
      try {
        state.menuData = await window.DBService.getMenu();
        state.menuLoadDiagnostics = window.menuLoadDiagnostics || null;
        state.menuLoadError = null;
        window.Catalog.render();
        window.Cart.syncMenu(state.menuData);
      } catch (error) {
        console.error('[Едоварня] Не удалось прочитать коллекцию menu:', error);
        showMenuError(error);
      }
    }

    if (needsReviews) await window.Reviews.load();
  }

  function init() {
    if (window.AOS) window.AOS.init({ duration: 650, easing: 'ease-out-cubic', once: true, offset: 70 });
    setActiveNavigation();
    updateCurrentYear();

    window.Auth.init();
    window.Cart.init();
    window.Catalog.init();
    window.Reviews.init();
    window.Checkout.init();

    loadPageData().catch((error) => {
      console.error('[Едоварня] Ошибка инициализации страницы:', error);
      showMenuError(error);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
