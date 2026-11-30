(() => {
  const state = window.SiteState;
  let authMode = 'login';

  function friendlyError(error) {
    const messages = {
      'auth/email-already-in-use': 'Этот email уже зарегистрирован. Попробуйте войти.',
      'auth/invalid-email': 'Проверьте правильность email.',
      'auth/weak-password': 'Пароль должен содержать не менее 6 символов.',
      'auth/user-not-found': 'Пользователь с таким email не найден.',
      'auth/wrong-password': 'Неверный email или пароль.',
      'auth/invalid-credential': 'Неверный email или пароль.',
      'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.',
      'auth/network-request-failed': 'Нет соединения с Firebase. Проверьте интернет.',
      'auth/operation-not-allowed': 'В Firebase Console включите способ входа Email/Password.'
    };
    return messages[error?.code] || error?.message || 'Не удалось выполнить действие. Попробуйте ещё раз.';
  }

  function updateUI() {
    const openButton = document.getElementById('openAuthBtn');
    const greeting = document.getElementById('userGreeting');
    const reviewNote = document.getElementById('reviewAuthNote');
    const reviewButton = document.getElementById('submitReviewBtn');
    const accountActions = document.getElementById('accountActions');
    const authForm = document.getElementById('authForm');
    const tabs = document.getElementById('authTabs');
    const title = document.getElementById('authTitle');
    const accountEmail = document.getElementById('accountEmail');

    if (state.currentUser) {
      const displayName = state.currentUser.profile?.firstName || state.currentUser.displayName || state.currentUser.email?.split('@')[0] || 'Пользователь';
      if (openButton) openButton.textContent = 'Мой аккаунт';
      if (greeting) { greeting.textContent = `Привет, ${displayName}`; greeting.hidden = false; }
      if (reviewNote) reviewNote.textContent = 'Отзыв будет опубликован от имени вашего аккаунта.';
      if (reviewButton) reviewButton.disabled = false;
      if (accountActions) accountActions.hidden = false;
      if (tabs) tabs.hidden = true;
      if (authForm) authForm.hidden = true;
      if (title) title.textContent = 'Ваш аккаунт';
      if (accountEmail) accountEmail.textContent = state.currentUser.email || '';
    } else {
      if (openButton) openButton.textContent = 'Войти / Регистрация';
      if (greeting) greeting.hidden = true;
      if (reviewNote) reviewNote.textContent = 'Войдите или зарегистрируйтесь, чтобы оставить отзыв.';
      if (reviewButton) reviewButton.disabled = true;
      if (accountActions) accountActions.hidden = true;
      if (tabs) tabs.hidden = false;
      if (authForm) authForm.hidden = false;
      if (title) title.textContent = 'Личный кабинет';
    }
  }

  function setMode(mode) {
    authMode = mode === 'register' ? 'register' : 'login';
    document.querySelectorAll('[data-auth-mode]').forEach((button) => {
      button.classList.toggle('active', button.dataset.authMode === authMode);
      button.setAttribute('aria-selected', String(button.dataset.authMode === authMode));
    });
    const nameWrap = document.getElementById('authNameWrap');
    const phoneWrap = document.getElementById('authPhoneWrap');
    const submit = document.getElementById('authSubmitBtn');
    const forgot = document.getElementById('forgotPasswordBtn');
    const form = document.getElementById('authForm');
    if (nameWrap) nameWrap.hidden = authMode !== 'register';
    if (phoneWrap) phoneWrap.hidden = authMode !== 'register';
    if (submit) submit.textContent = authMode === 'register' ? 'Создать аккаунт' : 'Войти';
    if (forgot) forgot.hidden = authMode !== 'login';
    if (form) form.reset();
    window.SiteUI.setMessage('authError', '');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const submit = document.getElementById('authSubmitBtn');
    if (!submit) return;
    submit.disabled = true;
    submit.textContent = authMode === 'register' ? 'Создаём аккаунт…' : 'Входим…';
    window.SiteUI.setMessage('authError', '');

    try {
      if (authMode === 'register') {
        const firstName = String(values.firstName || '').trim();
        if (!firstName) throw new Error('Введите имя.');
        const credential = await window.firebase.auth().createUserWithEmailAndPassword(String(values.email).trim(), values.password);
        await credential.user.updateProfile({ displayName: firstName });
        const profile = {
          uid: credential.user.uid,
          email: credential.user.email,
          firstName,
          lastName: '',
          phone: String(values.phone || '').trim(),
          role: 'customer',
          createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
        };
        await window.db.collection('users').doc(credential.user.uid).set(profile, { merge: true });
        state.currentUser = { uid: credential.user.uid, email: credential.user.email, displayName: firstName, profile };
        window.SiteUI.showToast('Аккаунт создан!');
        window.SiteUI.toggleModal('authModal', false);
      } else {
        await window.firebase.auth().signInWithEmailAndPassword(String(values.email).trim(), values.password);
        window.SiteUI.showToast('Вы вошли в аккаунт');
        window.SiteUI.toggleModal('authModal', false);
      }
      updateUI();
    } catch (error) {
      console.error('[Едоварня] Ошибка авторизации:', error);
      window.SiteUI.setMessage('authError', friendlyError(error));
    } finally {
      submit.disabled = false;
      submit.textContent = authMode === 'register' ? 'Создать аккаунт' : 'Войти';
    }
  }

  async function refreshProfile(user) {
    if (!user) {
      state.currentUser = null;
      updateUI();
      return;
    }

    let profile = {};
    try {
      const snapshot = await window.db.collection('users').doc(user.uid).get();
      if (snapshot.exists) {
        profile = snapshot.data();
      } else {
        profile = {
          uid: user.uid,
          email: user.email || '',
          firstName: user.displayName || '',
          lastName: '',
          phone: '',
          role: 'customer',
          createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
        };
        await window.db.collection('users').doc(user.uid).set(profile, { merge: true });
      }
    } catch (error) {
      console.warn('[Едоварня] Профиль пользователя не удалось загрузить:', error);
    }

    state.currentUser = { uid: user.uid, email: user.email, displayName: user.displayName, profile };
    updateUI();
    const firstName = profile.firstName || user.displayName || '';
    const nameInput = document.querySelector('#checkoutForm [name="firstName"]');
    const phoneInput = document.querySelector('#checkoutForm [name="phone"]');
    if (nameInput && firstName) nameInput.value = firstName;
    if (phoneInput && profile.phone) phoneInput.value = profile.phone;
  }

  function open(message = '') {
    if (state.currentUser) {
      const form = document.getElementById('authForm');
      const actions = document.getElementById('accountActions');
      if (form) form.hidden = true;
      if (actions) actions.hidden = false;
    } else {
      setMode('login');
    }
    window.SiteUI.setMessage('authError', message);
    window.SiteUI.toggleModal('authModal', true);
  }

  function init() {
    const openButton = document.getElementById('openAuthBtn');
    const closeButton = document.getElementById('closeAuthBtn');
    const modal = document.getElementById('authModal');
    const form = document.getElementById('authForm');
    if (openButton) openButton.addEventListener('click', () => open());
    if (closeButton) closeButton.addEventListener('click', () => window.SiteUI.toggleModal('authModal', false));
    if (modal) modal.addEventListener('click', (event) => {
      if (event.target === modal) window.SiteUI.toggleModal('authModal', false);
    });
    document.querySelectorAll('[data-auth-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.authMode)));
    if (form) form.addEventListener('submit', handleSubmit);

    const signOutButton = document.getElementById('signOutBtn');
    if (signOutButton) signOutButton.addEventListener('click', async () => {
      try {
        await window.firebase.auth().signOut();
        window.SiteUI.toggleModal('authModal', false);
        window.SiteUI.showToast('Вы вышли из аккаунта');
      } catch (error) {
        window.SiteUI.setMessage('authError', friendlyError(error));
      }
    });

    const forgotButton = document.getElementById('forgotPasswordBtn');
    if (forgotButton) forgotButton.addEventListener('click', async () => {
      const emailInput = document.querySelector('#authForm [name="email"]');
      const email = emailInput?.value.trim();
      if (!email) return window.SiteUI.setMessage('authError', 'Сначала введите email.');
      try {
        await window.firebase.auth().sendPasswordResetEmail(email);
        window.SiteUI.setMessage('authError', 'Письмо для сброса пароля отправлено на email.');
      } catch (error) {
        window.SiteUI.setMessage('authError', friendlyError(error));
      }
    });

    if (window.firebase?.auth && window.db) {
      window.firebase.auth().onAuthStateChanged((user) => refreshProfile(user));
    } else {
      console.warn('[Едоварня] Авторизация недоступна: Firebase не инициализирован.');
    }
    updateUI();
  }

  window.Auth = { init, open, setMode, getCurrentUser: () => state.currentUser, updateUI };
})();
