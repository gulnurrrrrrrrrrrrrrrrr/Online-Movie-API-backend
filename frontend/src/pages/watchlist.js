import { watchlistAPI } from '../api.js';
import { toast } from '../toast.js';
import { navigate } from '../router.js';
import { movieEmoji } from './movies.js';

export async function renderWatchlist() {
  document.getElementById('root').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">My <span class="accent">Watchlist</span></h1>
          <p class="page-subtitle">Films you plan to watch</p>
        </div>
      </div>
      <div id="watchlist-container"><div class="loader"><div class="spinner"></div></div></div>
    </div>`;

  try {
    const data = await watchlistAPI.getAll();
    const items = data.data || [];
    const container = document.getElementById('watchlist-container');

    if (!items.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📋</div>
          <h3>Empty Watchlist</h3>
          <p>Go to Films and add movies to your watchlist</p>
          <button class="btn btn--primary" style="margin-top:16px" id="go-movies-btn">Browse Films</button>
        </div>`;
      container.querySelector('#go-movies-btn').addEventListener('click', () => navigate('movies'));
      return;
    }

    container.innerHTML = `
      <div class="watchlist-list">
        ${items.map((w, i) => {
          const m = w.movie || {};
          return `
            <div class="watchlist-item" data-id="${m.id || w.movie_id}">
              <div class="watchlist-item__rank">${String(i + 1).padStart(2, '0')}</div>
              <div class="watchlist-item__emoji">${movieEmoji(m.title || 'A')}</div>
              <div class="watchlist-item__info">
                <div class="watchlist-item__title">${m.title || 'Unknown'}</div>
                <div class="watchlist-item__meta">
                  ${m.release_year ? `<span>📅 ${m.release_year}</span>` : ''}
                  ${m.rating ? `<span>⭐ ${m.rating.toFixed(1)}</span>` : ''}
                  ${m.genre ? `<span class="pill">${m.genre.name}</span>` : ''}
                </div>
              </div>
              <div class="watchlist-item__actions">
                <button class="btn btn--outline btn--sm view-btn" data-movie-id="${m.id}">View</button>
                <button class="btn btn--danger btn--sm remove-btn" data-movie-id="${m.id || w.movie_id}" data-title="${m.title}">Remove</button>
              </div>
            </div>`;
        }).join('')}
      </div>`;

    container.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', () => navigate('movie-detail', { id: btn.dataset.movieId }));
    });
    container.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await watchlistAPI.remove(btn.dataset.movieId);
          toast(`"${btn.dataset.title}" removed`);
          renderWatchlist();
        } catch(e) { toast(e.message, 'error'); }
      });
    });
  } catch(e) { toast(e.message, 'error'); }
}
