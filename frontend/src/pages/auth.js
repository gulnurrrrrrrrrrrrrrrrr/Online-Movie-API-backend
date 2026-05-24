import { authAPI, setToken } from '../api.js';
import { store } from '../store.js';
import { toast } from '../toast.js';
import { navigate } from '../router.js';

let mode = 'login';

export function renderAuth() {
  document.getElementById('root').innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-logo">🎬 <span>Cine</span>Vault</div>
        <p class="auth-subtitle">Your personal cinematic universe</p>

        <div class="tab-bar">
          <button class="tab-bar__btn tab-bar__btn--active" data-mode="login">Sign In</button>
          <button class="tab-bar__btn" data-mode="register">Register</button>
        </div>

        <div class="form-error" id="auth-error" style="display:none"></div>

        <div class="form-group">
          <label class="form-label">Username</label>
          <input class="form-input" id="auth-username" type="text" placeholder="your_username" autocomplete="username" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-input" id="auth-password" type="password" placeholder="••••••••" autocomplete="current-password" />
        </div>
        <button class="btn btn--primary btn--full" id="auth-submit">Sign In</button>

        <p class="auth-footer" id="auth-switch">
          Don't have an account? <a href="#" id="auth-switch-link">Register</a>
        </p>
      </div>
    </div>
  `;

  document.querySelectorAll('.tab-bar__btn').forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      document.querySelectorAll('.tab-bar__btn').forEach(b => b.classList.remove('tab-bar__btn--active'));
      btn.classList.add('tab-bar__btn--active');
      document.getElementById('auth-submit').textContent = mode === 'login' ? 'Sign In' : 'Create Account';
      document.getElementById('auth-error').style.display = 'none';
    });
  });

  document.getElementById('auth-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') submitAuth();
  });
  document.getElementById('auth-submit').addEventListener('click', submitAuth);
}

async function submitAuth() {
  const username = document.getElementById('auth-username').value.trim();
  const password = document.getElementById('auth-password').value;
  const errEl = document.getElementById('auth-error');
  errEl.style.display = 'none';

  if (!username || !password) {
    errEl.textContent = 'Please fill in all fields.';
    errEl.style.display = 'block';
    return;
  }

  const btn = document.getElementById('auth-submit');
  btn.disabled = true;
  btn.textContent = 'Loading…';

  try {
    const data = mode === 'login'
      ? await authAPI.login(username, password)
      : await authAPI.register(username, password);

    setToken(data.token);
    store.setState({ user: { username: data.username || username, role: data.role || 'user' } });
    toast(`Welcome, ${data.username || username}!`);
    navigate('movies');
  } catch (e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = mode === 'login' ? 'Sign In' : 'Create Account';
  }
}
