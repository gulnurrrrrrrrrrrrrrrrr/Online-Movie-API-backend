import './styles.css';
import { route, navigate } from './router.js';
import { renderAuth } from './pages/auth.js';
import { renderMovies } from './pages/movies.js';
import { renderMovieDetail } from './pages/movie-detail.js';
import { renderWatchlist } from './pages/watchlist.js';
import { renderDirectors } from './pages/directors.js';
import { renderGenres } from './pages/genres.js';
import { renderProfile } from './pages/profile.js';
import { renderNavbar, removeNavbar } from './components/navbar.js';
import { store } from './store.js';
import { profileAPI, getToken, clearToken } from './api.js';

// ─── REGISTER ROUTES ─────────────────────────────────────────────────────────
route('auth', () => {
  removeNavbar();
  renderAuth();
});

const withNavbar = (pageName, renderFn) => async (params) => {
  renderNavbar(pageName);
  await renderFn(params);
};

route('movies',       withNavbar('movies',    renderMovies));
route('movie-detail', withNavbar('movies',    renderMovieDetail));
route('watchlist',    withNavbar('watchlist', renderWatchlist));
route('directors',    withNavbar('directors', renderDirectors));
route('genres',       withNavbar('genres',    renderGenres));
route('profile',      withNavbar('profile',   renderProfile));

// ─── INIT ─────────────────────────────────────────────────────────────────────
async function init() {
  const token = getToken();
  if (token) {
    try {
      const data = await profileAPI.get();
      const u = data.data || {};
      store.setState({ user: { username: u.username, role: u.role, id: u.id } });
      navigate('movies');
    } catch {
      clearToken();
      navigate('auth');
    }
  } else {
    navigate('auth');
  }
}

init();
