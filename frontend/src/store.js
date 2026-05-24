// ─── GLOBAL STATE STORE ───────────────────────────────────────────────────────
class Store {
  constructor() {
    this.state = {
      user: null,
      movies: [],
      directors: [],
      genres: [],
      watchlist: [],
      activities: [],
      currentPage: 'auth',
      loading: false,
    };
    this._listeners = [];
  }

  getState() { return this.state; }

  setState(partial) {
    this.state = { ...this.state, ...partial };
    this._listeners.forEach(fn => fn(this.state));
  }

  subscribe(fn) {
    this._listeners.push(fn);
    return () => { this._listeners = this._listeners.filter(l => l !== fn); };
  }
}

export const store = new Store();
