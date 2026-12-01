(() => {
  const modalReturnFocus = new Map();
  const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  function visibleFocusableElements(modal) {
    return [...modal.querySelectorAll(FOCUSABLE)].filter((element) => (
      !element.closest('[hidden]') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      element.getClientRects().length > 0
    ));
  }

  function getActiveModal() {
    return [...document.querySelectorAll('.modal-overlay.open')].at(-1) || null;
  }

  function focusModal(modal) {
    const dialog = modal.querySelector('[role="dialog"]');
    const focusTarget = dialog?.querySelector('[autofocus]') || visibleFocusableElements(dialog || modal)[0] || dialog;
    focusTarget?.focus({ preventScroll: true });
  }

  function toggleModal(id, open) {
    const modal = document.getElementById(id);
    if (!modal) return;

    const shouldOpen = Boolean(open);
    const wasOpen = modal.classList.contains('open');
    if (shouldOpen === wasOpen) return;

    if (shouldOpen) {
      modalReturnFocus.set(id, document.activeElement instanceof HTMLElement ? document.activeElement : null);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      requestAnimationFrame(() => {
        if (modal.classList.contains('open')) focusModal(modal);
      });
      return;
    }

    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.toggle('modal-open', Boolean(getActiveModal()));

    if (!getActiveModal()) {
      const returnTarget = modalReturnFocus.get(id);
      modalReturnFocus.delete(id);
      if (returnTarget?.isConnected && !returnTarget.closest('[hidden]')) {
        returnTarget.focus({ preventScroll: true });
      }
    }
  }

  function handleModalKeydown(event) {
    const modal = getActiveModal();
    if (!modal) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      toggleModal(modal.id, false);
      return;
    }

    if (event.key !== 'Tab') return;
    const focusable = visibleFocusableElements(modal);
    if (!focusable.length) {
      event.preventDefault();
      modal.querySelector('[role="dialog"]')?.focus({ preventScroll: true });
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', handleModalKeydown);

  function setMessage(id, message) {
    const node = document.getElementById(id);
    if (!node) return;
    node.textContent = message || '';
    node.hidden = !message;
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => toast.classList.remove('show'), 2600);
  }

  window.SiteUI = { toggleModal, setMessage, showToast };
  window.showToast = showToast;
})();
