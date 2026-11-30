(() => {
  function toggleModal(id, open) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.toggle('open', Boolean(open));
    modal.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('modal-open', Boolean(document.querySelector('.modal-overlay.open')));
  }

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
