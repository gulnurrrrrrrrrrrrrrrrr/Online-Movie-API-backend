// ─── CLIENT-SIDE ROUTER ───────────────────────────────────────────────────────
import { store } from './store.js';

const routes = {};

export function route(name, fn) {
  routes[name] = fn;
}

export function navigate(page, params = {}) {
  store.setState({ currentPage: page, routeParams: params });
  const fn = routes[page];
  if (fn) fn(params);
}
