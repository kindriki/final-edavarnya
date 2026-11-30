(() => {
  const state = window.SiteState;
  const DEFAULT_DISH_IMAGE = 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80';

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function getExternalImage(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' ? url.href : DEFAULT_DISH_IMAGE;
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

  function cardMarkup(item) {
    const id = String(item.id);
    const favorite = state.favoriteDishIds.has(id);
    return `
      <article class="card">
        <div class="card-image-wrap">
          <img src="${escapeHtml(getExternalImage(item.imageUrl))}" alt="${escapeHtml(item.title)}" class="card-img" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_DISH_IMAGE}'">
          <span class="dish-category">${escapeHtml(item.category || 'Домашняя кухня')}</span>
          <button class="favorite-btn ${favorite ? 'is-favorite' : ''}" type="button" data-favorite="${escapeHtml(id)}" aria-label="${favorite ? 'Убрать из избранного' : 'Добавить в избранное'}" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button>
        </div>
        <div class="card-content">
          <div class="card-title-row"><h3 class="card-title">${escapeHtml(item.title || 'Блюдо')}</h3><span class="card-price">${Number(item.price).toLocaleString('ru-RU')} ₽</span></div>
          <p class="card-desc">${escapeHtml(item.description || 'Приготовлено с заботой и из свежих продуктов.')}</p>
          <button class="card-btn" type="button" data-add="${escapeHtml(id)}"><span aria-hidden="true">＋</span> В корзину</button>
        </div>
      </article>`;
  }

  function renderFilters() {
    const container = document.getElementById('filtersContainer');
    if (!container) return;
    const categories = ['Все', ...new Set(state.menuData.map((item) => item.category).filter(Boolean))];
    container.innerHTML = categories.map((category) => `
      <button class="filter-btn ${category === state.currentCategory ? 'active' : ''}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${category === state.currentCategory}">${escapeHtml(category)}</button>
    `).join('');
  }

  function renderMenu() {
    const grid = document.getElementById('menuGrid');
    if (!grid) return;
    const items = visibleItems();
    if (!items.length) {
      if (state.showFavoritesOnly) {
        grid.innerHTML = '<div class="empty-state favorites-empty"><span>♡</span><h3>Избранное пока пусто</h3><p>Нажимайте на сердечко у блюд, чтобы собрать свою подборку.</p></div>';
      } else if (state.menuLoadError) {
        grid.innerHTML = '<div class="empty-state"><span>⚠️</span><h3>Не удалось загрузить меню</h3><p>Проверьте настройки Firebase и правила доступа к коллекции menu. Подробности доступны в консоли браузера.</p></div>';
      } else if (state.menuLoadDiagnostics && state.menuLoadDiagnostics.documentsFound === 0) {
        grid.innerHTML = `<div class="empty-state"><span>🍽️</span><h3>Меню пока пустое</h3><p>Подключение к Firebase работает, но в проекте <strong>${escapeHtml(state.menuLoadDiagnostics.projectId)}</strong> коллекция <strong>menu</strong> пока не содержит блюд.</p></div>`;
      } else {
        grid.innerHTML = '<div class="empty-state"><span>🍽️</span><h3>Ничего не найдено</h3><p>Попробуйте изменить запрос или выбрать другую категорию.</p></div>';
      }
    } else {
      grid.innerHTML = items.map(cardMarkup).join('');
    }
    updateFavoritesCounter();
    if (window.AOS) window.AOS.refresh();
  }

  function renderFeatured() {
    const grid = document.getElementById('featuredMenuGrid');
    if (!grid) return;
    const items = state.menuData.slice(0, 3);
    grid.innerHTML = items.length
      ? items.map(cardMarkup).join('')
      : '<div class="empty-state"><p>Загляните в меню, чтобы выбрать блюда.</p></div>';
  }

  function updateFavoritesCounter() {
    const count = document.getElementById('favoritesCount');
    const button = document.getElementById('favoritesFilterBtn');
    if (count) count.textContent = String(state.favoriteDishIds.size);
    if (button) {
      button.classList.toggle('active', state.showFavoritesOnly);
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
