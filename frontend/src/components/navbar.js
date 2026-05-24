import { clearToken } from '../api.js';
import { store } from '../store.js';
import { navigate } from '../router.js';

const NAV_ITEMS = [
  { id: 'movies',    label: 'Films',     icon: '🎬' },
  { id: 'watchlist', label: 'Watchlist', icon: '📋' },
  { id: 'directors', label: 'Directors', icon: '🎥' },
  { id: 'genres',    label: 'Genres',    icon: '🏷️' },
  { id: 'profile',   label: 'Profile',   icon: '👤' },
];

export function renderNavbar(activePage) {
  let navbar = document.getElementById('navbar');
  if (!navbar) {
    navbar = document.createElement('header');
    navbar.id = 'navbar';
    navbar.className = 'navbar';
    document.body.insertBefore(navbar, document.getElementById('root'));
  }

  const { user } = store.getState();
  navbar.innerHTML = `
    <div class="navbar__brand" id="navbar-brand">
      🎬 <span class="navbar__brand-text">Cine<em>Vault</em></span>
    </div>
    <nav class="navbar__nav">
      ${NAV_ITEMS.map(item => `
        <button class="navbar__btn ${activePage === item.id ? 'navbar__btn--active' : ''}" data-page="${item.id}">
          <span class="navbar__btn-icon">${item.icon}</span>
          <span class="navbar__btn-label">${item.label}</span>
        </button>`).join('')}
    </nav>
    <div class="navbar__right">
      ${user ? `<span class="navbar__user">👋 <strong>${user.username}</strong></span>` : ''}
      <button class="btn btn--outline btn--sm" id="navbar-logout">Sign Out</button>
    </div>`;

  navbar.querySelectorAll('.navbar__btn').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.page));
  });
  document.getElementById('navbar-brand').addEventListener('click', () => navigate('movies'));
  document.getElementById('navbar-logout').addEventListener('click', () => {
    clearToken();
    store.setState({ user: null });
    removeNavbar();
    navigate('auth');
  });
}

export function removeNavbar() {
  const navbar = document.getElementById('navbar');
  if (navbar) navbar.remove();
}
