import { moviesAPI, directorsAPI, genresAPI, watchlistAPI } from '../api.js';
import { store } from '../store.js';
import { toast } from '../toast.js';
import { navigate } from '../router.js';
import { createModal, closeModal } from '../components/modal.js';

const EMOJIS = ['🎬','🎥','🍿','🎞️','📽️','🎭','🌟','🔭','⚔️','🚀','🧠','👁️','🗡️','🌊','🔥','🕵️','🧟','🧙','🦹','🐉'];
export function movieEmoji(title) { return EMOJIS[(title || '').charCodeAt(0) % EMOJIS.length]; }

let searchTimer = null;

export async function renderMovies() {
  const root = document.getElementById('root');
  root.innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">All <span class="accent">Films</span></h1>
          <p class="page-subtitle">Browse and manage your movie collection</p>
        </div>
        <button class="btn btn--primary" id="add-movie-btn">＋ Add Film</button>
      </div>

      <div class="stats-row" id="stats-row">
        <div class="stat-card skeleton"></div>
        <div class="stat-card skeleton"></div>
        <div class="stat-card skeleton"></div>
        <div class="stat-card skeleton"></div>
      </div>

      <div class="search-bar">
        <span class="search-bar__icon">🔍</span>
        <input class="search-bar__input" id="movie-search" type="text" placeholder="Search by title…" />
        <button class="btn btn--outline btn--sm" id="search-clear" style="display:none">Clear</button>
      </div>

      <div id="movies-container" class="movies-grid-wrap">
        <div class="loader"><div class="spinner"></div></div>
      </div>
    </div>
  `;

  document.getElementById('add-movie-btn').addEventListener('click', openAddMovieModal);
  document.getElementById('movie-search').addEventListener('input', onSearch);
  document.getElementById('search-clear').addEventListener('click', () => {
    document.getElementById('movie-search').value = '';
    document.getElementById('search-clear').style.display = 'none';
    renderGrid(store.getState().movies);
  });

  const [moviesData, dirsData, genresData] = await Promise.all([
    moviesAPI.getAll().catch(() => ({ data: [] })),
    directorsAPI.getAll().catch(() => ({ data: [] })),
    genresAPI.getAll().catch(() => ({ data: [] })),
  ]);

  store.setState({
    movies: moviesData.data || [],
    directors: dirsData.data || [],
    genres: genresData.data || [],
  });

  renderStats(store.getState().movies);
  renderGrid(store.getState().movies);
}

function renderStats(movies) {
  const avg = movies.length
    ? (movies.reduce((s, m) => s + (m.rating || 0), 0) / movies.length).toFixed(1)
    : '—';
  const maxYear = movies.length ? Math.max(...movies.map(m => m.release_year || 0)) : '—';
  const { genres } = store.getState();

  document.getElementById('stats-row').innerHTML = `
    <div class="stat-card">
      <div class="stat-card__value">${movies.length}</div>
      <div class="stat-card__label">Total Films</div>
    </div>
    <div class="stat-card">
      <div class="stat-card__value">${avg}</div>
      <div class="stat-card__label">Avg Rating</div>
    </div>
    <div class="stat-card">
      <div class="stat-card__value">${maxYear || '—'}</div>
      <div class="stat-card__label">Latest Year</div>
    </div>
    <div class="stat-card">
      <div class="stat-card__value">${genres.length}</div>
      <div class="stat-card__label">Genres</div>
    </div>
  `;
}

export function renderGrid(movies) {
  const container = document.getElementById('movies-container');
  if (!container) return;
  if (!movies.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">🎬</div>
        <h3>No Films Yet</h3>
        <p>Add your first film to get started</p>
        <button class="btn btn--primary" style="margin-top:16px" onclick="document.getElementById('add-movie-btn').click()">Add Film</button>
      </div>`;
    return;
  }
  container.innerHTML = `<div class="movies-grid">${movies.map(movieCard).join('')}</div>`;

  container.querySelectorAll('.movie-card__body').forEach(body => {
    body.addEventListener('click', () => navigate('movie-detail', { id: body.closest('.movie-card').dataset.id }));
  });
  container.querySelectorAll('.movie-card__poster').forEach(poster => {
    poster.addEventListener('click', () => navigate('movie-detail', { id: poster.closest('.movie-card').dataset.id }));
  });
  container.querySelectorAll('.btn--watchlist').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); addToWatchlist(btn.dataset.id, btn.dataset.title); });
  });
  container.querySelectorAll('.btn--edit-movie').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); openEditMovieModal(btn.dataset.id); });
  });
  container.querySelectorAll('.btn--delete-movie').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); deleteMovie(btn.dataset.id, btn.dataset.title); });
  });
}

function movieCard(m) {
  return `
    <div class="movie-card" data-id="${m.id}">
      <div class="movie-card__poster">
        <span class="movie-card__emoji">${movieEmoji(m.title)}</span>
        ${m.release_year ? `<span class="movie-card__year">${m.release_year}</span>` : ''}
        <div class="movie-card__overlay">
          <span class="movie-card__view-btn">View Details →</span>
        </div>
      </div>
      <div class="movie-card__body">
        <h3 class="movie-card__title">${m.title}</h3>
        <div class="movie-card__meta">
          <span class="movie-card__rating">⭐ ${m.rating ? m.rating.toFixed(1) : '—'}</span>
          ${m.genre ? `<span class="pill">${m.genre.name}</span>` : ''}
        </div>
        ${m.director ? `<div class="movie-card__director">🎬 ${m.director.name}</div>` : ''}
        <div class="movie-card__actions">
          <button class="btn btn--sm btn--ghost btn--watchlist" data-id="${m.id}" data-title="${m.title}">+ Watchlist</button>
          <button class="btn btn--sm btn--outline btn--edit-movie" data-id="${m.id}" title="Edit film">✏️</button>
          <button class="btn btn--sm btn--danger btn--delete-movie" data-id="${m.id}" data-title="${m.title}" title="Delete film">✕</button>
        </div>
      </div>
    </div>`;
}

function onSearch() {
  const q = document.getElementById('movie-search').value.trim();
  const clearBtn = document.getElementById('search-clear');
  clearBtn.style.display = q ? 'inline-flex' : 'none';
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    if (!q) { renderGrid(store.getState().movies); return; }
    try {
      const data = await moviesAPI.search(q);
      renderGrid(data.data || []);
    } catch(e) { toast(e.message, 'error'); }
  }, 350);
}

async function addToWatchlist(id, title) {
  try {
    await watchlistAPI.add(id);
    toast(`"${title}" added to watchlist`);
  } catch(e) { toast(e.message, 'error'); }
}

async function deleteMovie(id, title) {
  if (!confirm(`Delete "${title}"?`)) return;
  try {
    await moviesAPI.delete(id);
    toast(`"${title}" deleted`);
    store.setState({ movies: store.getState().movies.filter(m => String(m.id) !== String(id)) });
    renderStats(store.getState().movies);
    renderGrid(store.getState().movies);
  } catch(e) { toast(e.message, 'error'); }
}

// ── Add Movie ──────────────────────────────────────────────────────────────
function openAddMovieModal() {
  const { directors, genres } = store.getState();
  const dirOpts  = directors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
  const genreOpts = genres.map(g => `<option value="${g.id}">${g.name}</option>`).join('');

  createModal('movie-modal', 'Add New Film', movieFormHTML('', {}, dirOpts, genreOpts), async (overlay) => {
    const title = overlay.querySelector('#m-title').value.trim();
    if (!title) { toast('Title is required', 'error'); return; }
    try {
      const movie = await moviesAPI.create(buildMoviePayload(overlay));
      closeModal('movie-modal');
      toast(`"${title}" added!`);
      store.setState({ movies: [...store.getState().movies, movie.data || movie] });
      renderStats(store.getState().movies);
      renderGrid(store.getState().movies);
    } catch(e) { toast(e.message, 'error'); }
  }, 'Add Film');
}

// ── Edit Movie ─────────────────────────────────────────────────────────────
async function openEditMovieModal(id) {
  const { directors, genres } = store.getState();
  const dirOpts   = directors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
  const genreOpts = genres.map(g => `<option value="${g.id}">${g.name}</option>`).join('');

  let movie;
  try {
    const res = await moviesAPI.getById(id);
    movie = res.data || res;
  } catch(e) { toast('Failed to load film data', 'error'); return; }

  createModal('edit-movie-modal', 'Edit Film', movieFormHTML('edit-', movie, dirOpts, genreOpts), async (overlay) => {
    const title = overlay.querySelector('#edit-m-title').value.trim();
    if (!title) { toast('Title is required', 'error'); return; }
    try {
      const updated = await moviesAPI.update(id, buildMoviePayload(overlay, 'edit-'));
      closeModal('edit-movie-modal');
      toast(`"${title}" updated!`);
      // Replace in store
      const updatedMovie = updated.data || updated;
      store.setState({
        movies: store.getState().movies.map(m => String(m.id) === String(id) ? { ...m, ...updatedMovie } : m)
      });
      renderStats(store.getState().movies);
      renderGrid(store.getState().movies);
    } catch(e) { toast(e.message, 'error'); }
  }, 'Save Changes');

  // Pre-fill fields after modal is rendered
  setTimeout(() => {
    const set = (sel, val) => { const el = document.querySelector(sel); if (el && val != null) el.value = val; };
    set(`#edit-m-title`,    movie.title);
    set(`#edit-m-year`,     movie.release_year);
    set(`#edit-m-rating`,   movie.rating);
    set(`#edit-m-duration`, movie.duration);
    set(`#edit-m-lang`,     movie.language);
    set(`#edit-m-desc`,     movie.description);
    set(`#edit-m-director`, movie.director_id || movie.director?.id);
    set(`#edit-m-genre`,    movie.genre_id    || movie.genre?.id);
  }, 50);
}

// ── Shared helpers ─────────────────────────────────────────────────────────
function movieFormHTML(prefix, m, dirOpts, genreOpts) {
  const p = prefix;
  return `
    <div class="form-group"><label class="form-label">Title *</label>
      <input class="form-input" id="${p}m-title" placeholder="Film title" value="${m.title || ''}" /></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Year</label>
        <input class="form-input" id="${p}m-year" type="number" placeholder="2024" min="1888" max="2030" value="${m.release_year || ''}" /></div>
      <div class="form-group"><label class="form-label">Rating (0–10)</label>
        <input class="form-input" id="${p}m-rating" type="number" placeholder="7.5" min="0" max="10" step="0.1" value="${m.rating || ''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Duration (min)</label>
        <input class="form-input" id="${p}m-duration" type="number" placeholder="120" value="${m.duration || ''}" /></div>
      <div class="form-group"><label class="form-label">Language</label>
        <input class="form-input" id="${p}m-lang" placeholder="English" value="${m.language || ''}" /></div>
    </div>
    <div class="form-group"><label class="form-label">Description</label>
      <textarea class="form-input form-textarea" id="${p}m-desc" rows="3" placeholder="Brief synopsis…">${m.description || ''}</textarea></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Director</label>
        <select class="form-input form-select" id="${p}m-director">
          <option value="">— Select —</option>${dirOpts}</select></div>
      <div class="form-group"><label class="form-label">Genre</label>
        <select class="form-input form-select" id="${p}m-genre">
          <option value="">— Select —</option>${genreOpts}</select></div>
    </div>`;
}

function buildMoviePayload(overlay, prefix = '') {
  const p = prefix;
  return {
    title:        overlay.querySelector(`#${p}m-title`).value.trim(),
    release_year: parseInt(overlay.querySelector(`#${p}m-year`).value)     || 0,
    rating:       parseFloat(overlay.querySelector(`#${p}m-rating`).value) || 0,
    duration:     parseInt(overlay.querySelector(`#${p}m-duration`).value) || 0,
    language:     overlay.querySelector(`#${p}m-lang`).value.trim()        || 'English',
    description:  overlay.querySelector(`#${p}m-desc`).value.trim(),
    director_id:  parseInt(overlay.querySelector(`#${p}m-director`).value) || undefined,
    genre_id:     parseInt(overlay.querySelector(`#${p}m-genre`).value)    || undefined,
  };
}
