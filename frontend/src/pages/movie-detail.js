import { moviesAPI, reviewsAPI, watchlistAPI, directorsAPI, genresAPI } from '../api.js';
import { toast } from '../toast.js';
import { navigate } from '../router.js';
import { movieEmoji } from './movies.js';
import { createModal, closeModal } from '../components/modal.js';

export async function renderMovieDetail({ id }) {
  const root = document.getElementById('root');
  root.innerHTML = `
    <div class="page">
      <button class="btn btn--outline btn--sm back-btn" id="back-btn">← Back to Films</button>
      <div class="loader" style="margin-top:40px"><div class="spinner"></div></div>
    </div>`;
  document.getElementById('back-btn').addEventListener('click', () => navigate('movies'));

  try {
    const [movieRes, reviewsRes] = await Promise.all([
      moviesAPI.getById(id),
      reviewsAPI.getByMovie(id).catch(() => ({ data: [] })),
    ]);

    const m = movieRes.data || movieRes;
    const reviews = reviewsRes.data || [];
    const stars = m.rating ? '⭐'.repeat(Math.min(Math.round(m.rating / 2), 5)) : '';

    root.innerHTML = `
      <div class="page">
        <button class="btn btn--outline btn--sm back-btn" id="back-btn">← Back to Films</button>

        <div class="detail-hero">
          <div class="detail-poster">${movieEmoji(m.title)}</div>
          <div class="detail-info">
            <div class="detail-meta-top">
              ${m.genre     ? `<span class="pill pill--accent">${m.genre.name}</span>` : ''}
              ${m.language  ? `<span class="pill">${m.language}</span>` : ''}
            </div>
            <h1 class="detail-title">${m.title}</h1>
            <div class="detail-meta">
              ${m.release_year ? `<span>📅 ${m.release_year}</span>` : ''}
              ${m.director    ? `<span>🎬 ${m.director.name}</span>` : ''}
              ${m.duration    ? `<span>⏱ ${m.duration} min</span>` : ''}
            </div>
            ${m.rating ? `<div class="detail-rating">${stars} <span>${m.rating.toFixed(1)}</span><small>/10</small></div>` : ''}
            ${m.description ? `<p class="detail-desc">${m.description}</p>` : ''}
            <div class="detail-actions">
              <button class="btn btn--primary"  id="detail-watchlist-btn">＋ Add to Watchlist</button>
              <button class="btn btn--outline"  id="detail-edit-btn">✏️ Edit Film</button>
              <button class="btn btn--danger"   id="detail-delete-btn">🗑 Delete Film</button>
            </div>
          </div>
        </div>

        <div class="reviews-section">
          <h2 class="section-title">Reviews <span class="badge">${reviews.length}</span></h2>

          <div class="review-form card">
            <h4 class="review-form__title">Write a Review</h4>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Rating (1–10)</label>
                <input class="form-input" id="rv-rating" type="number" min="1" max="10" placeholder="8" />
              </div>
              <div class="form-group" style="flex:3">
                <label class="form-label">Your Comment</label>
                <input class="form-input" id="rv-comment" type="text" placeholder="Share your thoughts…" />
              </div>
            </div>
            <button class="btn btn--primary btn--sm" id="rv-submit">Post Review</button>
          </div>

          <div id="reviews-list">
            ${reviews.length === 0
              ? `<div class="empty-state empty-state--small"><div class="empty-state__icon">💬</div><p>No reviews yet. Be the first!</p></div>`
              : reviews.map(reviewCard).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('back-btn').addEventListener('click', () => navigate('movies'));

    document.getElementById('detail-watchlist-btn').addEventListener('click', async () => {
      try { await watchlistAPI.add(m.id); toast(`"${m.title}" added to watchlist`); }
      catch(e) { toast(e.message, 'error'); }
    });

    document.getElementById('detail-edit-btn').addEventListener('click', () => openEditModal(m));

    document.getElementById('detail-delete-btn').addEventListener('click', async () => {
      if (!confirm(`Delete "${m.title}"?`)) return;
      try {
        await moviesAPI.delete(m.id);
        toast(`"${m.title}" deleted`);
        navigate('movies');
      } catch(e) { toast(e.message, 'error'); }
    });

    document.getElementById('rv-submit').addEventListener('click', () => submitReview(m.id));
    document.getElementById('rv-comment').addEventListener('keydown', e => {
      if (e.key === 'Enter') submitReview(m.id);
    });

  } catch(e) {
    toast(e.message, 'error');
    navigate('movies');
  }
}

// ── Edit Modal ─────────────────────────────────────────────────────────────
async function openEditModal(m) {
  const [dirsRes, genresRes] = await Promise.all([
    directorsAPI.getAll().catch(() => ({ data: [] })),
    genresAPI.getAll().catch(() => ({ data: [] })),
  ]);
  const directors = dirsRes.data || [];
  const genres    = genresRes.data || [];

  const dirOpts   = directors.map(d => `<option value="${d.id}" ${d.id === (m.director_id || m.director?.id) ? 'selected' : ''}>${d.name}</option>`).join('');
  const genreOpts = genres.map(g => `<option value="${g.id}" ${g.id === (m.genre_id || m.genre?.id) ? 'selected' : ''}>${g.name}</option>`).join('');

  createModal('edit-movie-modal', `Edit: ${m.title}`, `
    <div class="form-group"><label class="form-label">Title *</label>
      <input class="form-input" id="em-title" value="${m.title || ''}" /></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Year</label>
        <input class="form-input" id="em-year" type="number" value="${m.release_year || ''}" /></div>
      <div class="form-group"><label class="form-label">Rating (0–10)</label>
        <input class="form-input" id="em-rating" type="number" step="0.1" value="${m.rating || ''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Duration (min)</label>
        <input class="form-input" id="em-duration" type="number" value="${m.duration || ''}" /></div>
      <div class="form-group"><label class="form-label">Language</label>
        <input class="form-input" id="em-lang" value="${m.language || ''}" /></div>
    </div>
    <div class="form-group"><label class="form-label">Description</label>
      <textarea class="form-input form-textarea" id="em-desc" rows="3">${m.description || ''}</textarea></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Director</label>
        <select class="form-input form-select" id="em-director">
          <option value="">— Select —</option>${dirOpts}</select></div>
      <div class="form-group"><label class="form-label">Genre</label>
        <select class="form-input form-select" id="em-genre">
          <option value="">— Select —</option>${genreOpts}</select></div>
    </div>
  `, async (overlay) => {
    const title = overlay.querySelector('#em-title').value.trim();
    if (!title) { toast('Title is required', 'error'); return; }
    try {
      await moviesAPI.update(m.id, {
        title,
        release_year: parseInt(overlay.querySelector('#em-year').value)       || 0,
        rating:       parseFloat(overlay.querySelector('#em-rating').value)   || 0,
        duration:     parseInt(overlay.querySelector('#em-duration').value)   || 0,
        language:     overlay.querySelector('#em-lang').value.trim()          || 'English',
        description:  overlay.querySelector('#em-desc').value.trim(),
        director_id:  parseInt(overlay.querySelector('#em-director').value)   || undefined,
        genre_id:     parseInt(overlay.querySelector('#em-genre').value)      || undefined,
      });
      closeModal('edit-movie-modal');
      toast(`"${title}" updated!`);
      renderMovieDetail({ id: m.id }); // перезагружаем страницу
    } catch(e) { toast(e.message, 'error'); }
  }, 'Save Changes');
}

// ── Reviews ────────────────────────────────────────────────────────────────
function reviewCard(r) {
  const stars = '⭐'.repeat(Math.min(Math.round(r.rating / 2), 5));
  return `
    <div class="review-card">
      <div class="review-card__header">
        <span class="review-card__author">User #${r.user_id}</span>
        <span class="review-card__rating">${stars} <strong>${r.rating}</strong>/10</span>
      </div>
      <p class="review-card__comment">${r.comment || '<em>No comment</em>'}</p>
    </div>`;
}

async function submitReview(movieId) {
  const rating  = parseFloat(document.getElementById('rv-rating').value);
  const comment = document.getElementById('rv-comment').value.trim();
  if (!rating || rating < 1 || rating > 10) { toast('Rating must be 1–10', 'error'); return; }
  try {
    await reviewsAPI.create(movieId, { rating, comment });
    toast('Review posted!');
    renderMovieDetail({ id: movieId });
  } catch(e) { toast(e.message, 'error'); }
}
