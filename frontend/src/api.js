// ─── API CLIENT ──────────────────────────────────────────────────────────────
// In Docker: nginx proxies /api, /login, /register → backend:8080
// In local dev: Vite proxy does the same (see vite.config.js)
// So we always use relative paths (no http://localhost:8080)
const BASE_URL = '';

export function getToken()     { return localStorage.getItem('cv_token') || ''; }
export function setToken(t)    { localStorage.setItem('cv_token', t); }
export function clearToken()   { localStorage.removeItem('cv_token'); }

export async function api(method, path, body) {
  const token = getToken();
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE_URL}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const authAPI = {
  login:    (u, p) => api('POST', '/login',    { username: u, password: p }),
  register: (u, p) => api('POST', '/register', { username: u, password: p }),
};

export const moviesAPI = {
  getAll:  ()       => api('GET',    '/api/movies'),
  getById: (id)     => api('GET',    `/api/movies/${id}`),
  search:  (q)      => api('GET',    `/api/movies/search?q=${encodeURIComponent(q)}`),
  create:  (data)   => api('POST',   '/api/movies', data),
  update:  (id, d)  => api('PUT',    `/api/movies/${id}`, d),
  delete:  (id)     => api('DELETE', `/api/movies/${id}`),
};

export const reviewsAPI = {
  getByMovie: (movieId)       => api('GET',  `/api/movies/${movieId}/reviews`),
  create:     (movieId, data) => api('POST', `/api/movies/${movieId}/reviews`, data),
};

export const directorsAPI = {
  getAll:  ()     => api('GET',  '/api/directors'),
  create:  (data) => api('POST', '/api/directors', data),
};

export const genresAPI = {
  getAll:  ()     => api('GET',  '/api/genres'),
  create:  (data) => api('POST', '/api/genres', data),
};

export const watchlistAPI = {
  getAll: ()       => api('GET',    '/api/watchlist'),
  add:    (id)     => api('POST',   `/api/watchlist/${id}`),
  remove: (id)     => api('DELETE', `/api/watchlist/${id}`),
};

export const profileAPI = {
  get: () => api('GET', '/api/profile'),
};

export const activitiesAPI = {
  getAll: () => api('GET', '/api/activities'),
};
