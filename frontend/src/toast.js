// ─── TOAST NOTIFICATIONS ─────────────────────────────────────────────────────
let toastEl = null;
let toastTimer = null;

function ensureToast() {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'toast';
    document.body.appendChild(toastEl);
  }
}

export function toast(msg, type = 'success') {
  ensureToast();
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className = `toast toast--${type} toast--show`;
  toastTimer = setTimeout(() => { toastEl.className = 'toast'; }, 3500);
}
