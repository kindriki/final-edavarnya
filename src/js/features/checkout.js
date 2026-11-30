(() => {
  function closeCheckout() {
    window.SiteUI.toggleModal('checkoutModal', false);
    window.SiteUI.setMessage('checkoutError', '');
  }

  function setCheckoutError(message) {
    window.SiteUI.setMessage('checkoutError', message);
  }

  async function openCheckout() {
    const cartItems = window.Cart.getItems();
    if (!cartItems.length) return;
    const user = window.Auth.getCurrentUser();
    if (!user) {
      window.SiteUI.toggleModal('cartModal', false);
      window.Auth.open('Войдите или зарегистрируйтесь, чтобы оформить заказ.');
      return;
    }

    setCheckoutError('');
    window.SiteUI.toggleModal('cartModal', false);
    try {
      const savedAddress = await window.DBService.getLatestAddress(user.uid);
      const form = document.getElementById('checkoutForm');
      if (savedAddress && form) {
        for (const field of ['city', 'street', 'building', 'apartment', 'entrance', 'floor', 'comment']) {
          if (form.elements[field] && savedAddress[field] != null) form.elements[field].value = savedAddress[field];
        }
      }
    } catch (error) {
      console.warn('[Едоварня] Не удалось восстановить адрес:', error);
    }
    window.SiteUI.toggleModal('checkoutModal', true);
  }

  async function submitOrder(event) {
    event.preventDefault();
    const cartItems = window.Cart.getItems();
    if (!cartItems.length) return setCheckoutError('Корзина пуста.');
    const user = window.Auth.getCurrentUser();
    if (!user) return setCheckoutError('Войдите в аккаунт, чтобы оформить заказ.');

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const submit = document.getElementById('submitOrderBtn');
    if (!submit) return;

    const customer = { firstName: values.firstName, phone: values.phone };
    const address = {
      city: values.city,
      street: values.street,
      building: values.building,
      apartment: values.apartment,
      entrance: values.entrance,
      floor: values.floor,
      comment: values.comment
    };
    const orderItems = cartItems.map((item) => ({ id: item.id, quantity: item.quantity }));

    submit.disabled = true;
    submit.textContent = 'Сохраняем заказ…';
    setCheckoutError('');
    try {
      const orderId = await window.DBService.createOrder({
        customer,
        address,
        paymentMethod: values.paymentMethod,
        items: orderItems,
        promoCode: window.Cart.getPromoCode(),
        userId: user.uid
      });
      window.SiteUI.showToast(`Заказ №${orderId.slice(0, 8)} сохранён`);
      window.alert(`Заказ успешно создан!
Номер заказа: ${orderId}`);
      form.reset();
      window.Cart.clear();
      closeCheckout();
    } catch (error) {
      console.error('[Едоварня] Не удалось создать заказ:', error);
      setCheckoutError(error.message || 'Не удалось оформить заказ. Попробуйте ещё раз.');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Подтвердить заказ';
    }
  }

  function init() {
    const checkoutButton = document.getElementById('checkoutBtn');
    if (checkoutButton) checkoutButton.addEventListener('click', openCheckout);

    const closeButton = document.getElementById('closeCheckoutBtn');
    const cancelButton = document.getElementById('cancelCheckoutBtn');
    const modal = document.getElementById('checkoutModal');
    const form = document.getElementById('checkoutForm');
    if (closeButton) closeButton.addEventListener('click', closeCheckout);
    if (cancelButton) cancelButton.addEventListener('click', closeCheckout);
    if (modal) modal.addEventListener('click', (event) => {
      if (event.target === modal) closeCheckout();
    });
    if (form) form.addEventListener('submit', submitOrder);
  }

  window.Checkout = { init, open: openCheckout, close: closeCheckout };
})();
