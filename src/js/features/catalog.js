(() => {
  const state = window.SiteState;
  const DEFAULT_DISH_IMAGE = 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=640&q=65';

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function getExternalImage(value) {
    try {
      const url = new URL(String(value || ''));

      if (url.protocol !== 'https:') return DEFAULT_DISH_IMAGE;
      if (url.hostname === 'images.unsplash.com') {
        url.searchParams.set('auto', 'format');
        url.searchParams.set('fit', 'crop');
        url.searchParams.set('w', '640');
        url.searchParams.set('q', '65');
      }

      return url.href;
    } catch (error) {
      return DEFAULT_DISH_IMAGE;
    }
  }

  function visibleItems() {
    let items = state.menuData.filter((item) => state.currentCategory === 'Все' || item.category === state.currentCategory);
    if (state.showFavoritesOnly) items = items.filter((item) => state.favoriteDishIds.has(String(item.id)));
    const query = state.currentSearch.trim().toLocaleLowerCase('ru');
    if (query) {
      items = items.filter((item) => [item.title, item.description, item.category]
        .some((value) => String(value || '').toLocaleLowerCase('ru').includes(query)));
    }
    if (state.currentSort === 'price-asc') items.sort((a, b) => Number(a.price) - Number(b.price));
    if (state.currentSort === 'price-desc') items.sort((a, b) => Number(b.price) - Number(a.price));
    if (state.currentSort === 'name') items.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ru'));
    return items;
  }

  function cardMarkup(item, index = 0) {
    const id = String(item.id);
    const favorite = state.favoriteDishIds.has(id);
    return `
      <article class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-warm">
        <div class="relative overflow-hidden">
          <img src="${escapeHtml(getExternalImage(item.imageUrl))}" alt="${escapeHtml(item.title || 'Блюдо')}" width="640" height="416" decoding="async" class="aspect-[640/416] h-52 w-full bg-cream-200 object-cover transition-transform duration-700 ease-out group-hover:scale-105" loading="${index === 0 ? 'eager' : 'lazy'}" fetchpriority="${index === 0 ? 'high' : 'auto'}" onerror="this.onerror=null;this.src='${DEFAULT_DISH_IMAGE}'">
          <span class="absolute bottom-3 left-3 rounded-full border border-white/70 bg-cream/95 px-3 py-1.5 text-[0.7rem] font-extrabold text-brand-dark shadow-sm">${escapeHtml(item.category || 'Домашняя кухня')}</span>
          <button class="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-2xl leading-none text-brand shadow-md transition hover:scale-110 hover:bg-brand-light aria-pressed:animate-heart-pop" type="button" data-favorite="${escapeHtml(id)}" aria-label="${favorite ? 'Убрать из избранного' : 'Добавить в избранное'}" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button>
        </div>
        <div class="flex flex-1 flex-col p-5">
          <div class="mb-2 flex items-start justify-between gap-3"><h3 class="text-lg font-extrabold leading-snug text-ink">${escapeHtml(item.title || 'Блюдо')}</h3><span class="whitespace-nowrap text-lg font-extrabold text-brand-dark">${Number(item.price).toLocaleString('ru-RU')} ₽</span></div>
          <p class="mb-5 flex-1 text-sm leading-6 text-ink-muted">${escapeHtml(item.description || 'Приготовлено с заботой и из свежих продуктов.')}</p>
          <button class="btn-primary w-full gap-2 px-4" type="button" data-add="${escapeHtml(id)}"><span aria-hidden="true">＋</span> В корзину</button>
        </div>
      </article>`;
  }

  function renderFilters() {
    const container = document.getElementById('filtersContainer');
    if (!container) return;
    const categories = ['Все', ...new Set(state.menuData.map((item) => item.category).filter(Boolean))];
    container.innerHTML = categories.map((category) => `
      <button class="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-light/40 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white" type="button" data-category="${escapeHtml(category)}" aria-pressed="${category === state.currentCategory}">${escapeHtml(category)}</button>
    `).join('');
  }

  function renderMenu() {
    const grid = document.getElementById('menuGrid');
    if (!grid) return;
    const items = visibleItems();
    if (!items.length) {
      if (state.showFavoritesOnly) {
        grid.innerHTML = '<div class="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm leading-6 text-ink-muted"><span class="mb-2 text-4xl text-brand">♡</span><h3 class="mb-1 text-lg font-bold text-ink">Избранное пока пусто</h3><p>Нажимайте на сердечко у блюд, чтобы собрать свою подборку.</p></div>';
      } else if (state.menuLoadError) {
        grid.innerHTML = '<div class="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm leading-6 text-ink-muted"><span class="mb-2 text-4xl">⚠️</span><h3 class="mb-1 text-lg font-bold text-ink">Не удалось загрузить меню</h3><p>Проверьте настройки Firebase и правила доступа к коллекции menu. Подробности доступны в консоли браузера.</p></div>';
      } else if (state.menuLoadDiagnostics && state.menuLoadDiagnostics.documentsFound === 0) {
        grid.innerHTML = `<div class="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm leading-6 text-ink-muted"><span class="mb-2 text-4xl">🍽️</span><h3 class="mb-1 text-lg font-bold text-ink">Меню пока пустое</h3><p>Подключение к Firebase работает, но в проекте <strong>${escapeHtml(state.menuLoadDiagnostics.projectId)}</strong> коллекция <strong>menu</strong> пока не содержит блюд.</p></div>`;
      } else {
        grid.innerHTML = '<div class="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm leading-6 text-ink-muted"><span class="mb-2 text-4xl">🍽️</span><h3 class="mb-1 text-lg font-bold text-ink">Ничего не найдено</h3><p>Попробуйте изменить запрос или выбрать другую категорию.</p></div>';
      }
    } else {
      grid.innerHTML = items.map(cardMarkup).join('');
    }
    updateFavoritesCounter();

  }

  function renderFeatured() {
    const grid = document.getElementById('featuredMenuGrid');
    if (!grid) return;
    const items = state.menuData.slice(0, 3);
    grid.innerHTML = items.length
      ? items.map(cardMarkup).join('')
      : '<div class="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm leading-6 text-ink-muted"><p>Загляните в меню, чтобы выбрать блюда.</p></div>';
  }

  function updateFavoritesCounter() {
    const count = document.getElementById('favoritesCount');
    const button = document.getElementById('favoritesFilterBtn');
    if (count) count.textContent = String(state.favoriteDishIds.size);
    if (button) {
      button.setAttribute('aria-pressed', String(state.showFavoritesOnly));
    }
  }

  function saveFavorites() {
    try { localStorage.setItem(state.favoritesStorageKey, JSON.stringify([...state.favoriteDishIds])); }
    catch (error) { window.SiteUI.showToast('Избранное не удалось сохранить в этом браузере'); }
  }

  function render() {
    renderFilters();
    renderMenu();
    renderFeatured();
  }

  function init() {
    const search = document.getElementById('menuSearch');
    if (search) search.addEventListener('input', (event) => {
      state.currentSearch = event.target.value;
      renderMenu();
    });

    const clearSearch = document.getElementById('clearSearchBtn');
    if (clearSearch) clearSearch.addEventListener('click', () => {
      if (search) search.value = '';
      state.currentSearch = '';
      renderMenu();
      if (search) search.focus();
    });

    const sort = document.getElementById('sortMenu');
    if (sort) sort.addEventListener('change', (event) => {
      state.currentSort = event.target.value;
      renderMenu();
    });

    const filters = document.getElementById('filtersContainer');
    if (filters) filters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      state.currentCategory = button.dataset.category;
      state.showFavoritesOnly = false;
      renderFilters();
      renderMenu();
    });

    const favoritesButton = document.getElementById('favoritesFilterBtn');
    if (favoritesButton) favoritesButton.addEventListener('click', () => {
      state.showFavoritesOnly = !state.showFavoritesOnly;
      if (state.showFavoritesOnly) state.currentCategory = 'Все';
      renderFilters();
      renderMenu();
    });

    document.addEventListener('click', (event) => {
      const addButton = event.target.closest('[data-add]');
      if (addButton) {
        window.Cart.add(addButton.dataset.add);
        return;
      }
      const favoriteButton = event.target.closest('[data-favorite]');
      if (favoriteButton) {
        const id = String(favoriteButton.dataset.favorite);
        if (state.favoriteDishIds.has(id)) {
          state.favoriteDishIds.delete(id);
          window.SiteUI.showToast('Убрано из избранного');
        } else {
          state.favoriteDishIds.add(id);
          window.SiteUI.showToast('Добавлено в избранное ♥');
        }
        saveFavorites();
        renderMenu();
        renderFeatured();
      }
    });

    updateFavoritesCounter();
  }

  window.Catalog = { init, render, renderMenu, renderFeatured };
})();
