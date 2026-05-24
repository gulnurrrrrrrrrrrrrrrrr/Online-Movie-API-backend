export function createModal(id, title, bodyHTML, onConfirm, confirmLabel = 'Confirm') {
  const existing = document.getElementById(id);
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = id;
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal__header">
        <h3 class="modal__title">${title}</h3>
        <button class="modal__close btn btn--icon" aria-label="Close">✕</button>
      </div>
      <div class="modal__body">${bodyHTML}</div>
      <div class="modal__footer">
        <button class="btn btn--outline modal__cancel">Cancel</button>
        <button class="btn btn--primary modal__confirm">${confirmLabel}</button>
      </div>
    </div>
  `;

  overlay.querySelector('.modal__close').onclick = () => closeModal(id);
  overlay.querySelector('.modal__cancel').onclick = () => closeModal(id);
  overlay.querySelector('.modal__confirm').onclick = () => { if (onConfirm) onConfirm(overlay); };
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(id); });
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('modal-overlay--open'));
  return overlay;
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('modal-overlay--open');
  setTimeout(() => el.remove(), 200);
}
