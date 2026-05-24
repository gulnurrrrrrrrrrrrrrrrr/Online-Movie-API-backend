import { genresAPI } from '../api.js';
import { toast } from '../toast.js';
import { store } from '../store.js';
import { createModal, closeModal } from '../components/modal.js';

const COLORS = ['#e8c547','#c47d3e','#4aad6f','#5b8dee','#e05555','#9b6de8','#3eccc4','#e88b3e','#e85b8b','#7bc47f'];

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return `${r},${g},${b}`;
}

export async function renderGenres() {
  document.getElementById('root').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title"><span class="accent">Genres</span></h1>
          <p class="page-subtitle">Movie genres in your collection</p>
        </div>
        <button class="btn btn--primary" id="add-genre-btn">＋ Add Genre</button>
      </div>
      <div id="genres-container"><div class="loader"><div class="spinner"></div></div></div>
    </div>`;

  document.getElementById('add-genre-btn').addEventListener('click', openAddGenreModal);
  await loadGenres();
}

async function loadGenres() {
  try {
    const data = await genresAPI.getAll();
    store.setState({ genres: data.data || [] });
    renderGenreList(data.data || []);
  } catch(e) { toast(e.message, 'error'); }
}

function renderGenreList(genres) {
  const container = document.getElementById('genres-container');
  if (!genres.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state__icon">🏷️</div><h3>No Genres</h3><p>Add your first genre</p></div>`;
    return;
  }
  container.innerHTML = `
    <div class="genres-grid">
      ${genres.map((g, i) => {
        const col = COLORS[i % COLORS.length];
        const rgb = hexToRgb(col);
        return `
          <div class="genre-card" style="--genre-color:${col};--genre-rgb:${rgb}">
            <div class="genre-card__name">${g.name}</div>
          </div>`;
      }).join('')}
    </div>`;
}

function openAddGenreModal() {
  createModal('genre-modal', 'Add Genre', `
    <div class="form-group"><label class="form-label">Genre Name *</label>
      <input class="form-input" id="g-name" placeholder="Sci-Fi, Thriller, Drama…" /></div>
  `, async (overlay) => {
    const name = overlay.querySelector('#g-name').value.trim();
    if (!name) { toast('Name is required', 'error'); return; }
    try {
      await genresAPI.create({ name });
      closeModal('genre-modal');
      toast(`"${name}" added!`);
      loadGenres();
    } catch(e) { toast(e.message, 'error'); }
  }, 'Add Genre');
}
