(() => {
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function render(reviews) {
    const grid = document.getElementById('reviewsGrid');
    if (!grid) return;
    if (!reviews || reviews.length === 0) {
      grid.innerHTML = '<div class="col-span-full flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm leading-6 text-ink-muted"><span class="mb-2 text-4xl">💬</span><h3 class="mb-1 text-lg font-bold text-ink">Пока нет отзывов</h3><p>Станьте первым, кто поделится впечатлениями!</p></div>';
      return;
    }
    grid.innerHTML = reviews.map((review) => {
      const rating = Math.max(1, Math.min(5, Math.trunc(Number(review.rating) || 5)));
      let date = '';
      try {
        const raw = review.createdAt?.toDate ? review.createdAt.toDate() : (review.createdAt ? new Date(review.createdAt) : null);
        if (raw && !Number.isNaN(raw.getTime())) date = raw.toLocaleDateString('ru-RU');
      } catch (error) {
        date = '';
      }
      return `<article class="flex flex-col rounded-2xl border border-line bg-cream p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-card">
        <div class="mb-4 text-xl tracking-[0.18em] text-gold" aria-label="Оценка ${rating} из 5">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</div>
        <p class="mb-5 flex-1 text-sm italic leading-7 text-ink">${escapeHtml(review.text || '')}</p>
        <div class="flex items-center justify-between gap-3"><span class="text-sm font-extrabold text-brand-dark">${escapeHtml(review.name || 'Гость')}</span><span class="text-xs text-ink-muted">${escapeHtml(date)}</span></div>
      </article>`;
    }).join('');
    if (window.AOS) window.AOS.refresh();
  }

  async function load() {
    if (!document.getElementById('reviewsGrid')) return;
    try {
      render(await window.DBService.getReviews());
    } catch (error) {
      console.warn('[Едоварня] Отзывы недоступны:', error);
      render([]);
    }
  }

  function init() {
    const form = document.getElementById('reviewForm');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const user = window.Auth.getCurrentUser();
      if (!user) {
        window.Auth.open('Сначала войдите в аккаунт.');
        return;
      }
      const values = Object.fromEntries(new FormData(form).entries());
      const submit = document.getElementById('submitReviewBtn');
      if (!submit) return;
      submit.disabled = true;
      submit.textContent = 'Публикуем…';
      window.SiteUI.setMessage('reviewError', '');
      try {
        await window.DBService.createReview({
          uid: user.uid,
          name: user.profile?.firstName || user.displayName || user.email?.split('@')[0] || 'Пользователь',
          rating: Number(values.rating),
          text: String(values.text || '').trim()
        });
        form.reset();
        window.SiteUI.showToast('Спасибо за ваш отзыв!');
        await load();
      } catch (error) {
        console.error('[Едоварня] Не удалось сохранить отзыв:', error);
        window.SiteUI.setMessage('reviewError', error.message || 'Не удалось сохранить отзыв. Проверьте правила Firestore.');
      } finally {
        submit.disabled = false;
        submit.textContent = 'Опубликовать отзыв';
      }
    });
  }

  window.Reviews = { init, load, render };
})();
