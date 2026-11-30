(() => {
  const FAVORITES_KEY = 'edavarnya-favorites';
  let favorites = new Set();
  try {
    favorites = new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]').map(String));
  } catch (error) {
    console.warn('[Едоварня] Не удалось прочитать избранное:', error);
  }

  window.SiteState = {
    settings: { minOrderAmount: 500, freeDeliveryThreshold: 1500, deliveryCost: 199 },
    menuData: [],
    menuLoadError: null,
    menuLoadDiagnostics: null,
    currentUser: null,
    currentCategory: 'Все',
    currentSearch: '',
    currentSort: 'default',
    showFavoritesOnly: false,
    favoriteDishIds: favorites,
    favoritesStorageKey: FAVORITES_KEY
  };
})();
