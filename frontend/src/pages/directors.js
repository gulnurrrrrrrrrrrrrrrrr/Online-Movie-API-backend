import { directorsAPI } from '../api.js';
import { toast } from '../toast.js';
import { store } from '../store.js';
import { createModal, closeModal } from '../components/modal.js';

export async function renderDirectors() {
  document.getElementById('root').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title"><span class="accent">Directors</span></h1>
          <p class="page-subtitle">Film directors in your database</p>
        </div>
        <button class="btn btn--primary" id="add-director-btn">＋ Add Director</button>
      </div>
      <div id="directors-container"><div class="loader"><div class="spinner"></div></div></div>
    </div>`;

  document.getElementById('add-director-btn').addEventListener('click', openAddDirectorModal);
  await loadDirectors();
}

async function loadDirectors() {
  try {
    const data = await directorsAPI.getAll();
    store.setState({ directors: data.data || [] });
    renderDirectorList(data.data || []);
  } catch(e) { toast(e.message, 'error'); }
}

function renderDirectorList(directors) {
  const container = document.getElementById('directors-container');
  if (!directors.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state__icon">🎬</div><h3>No Directors</h3><p>Add your first director</p></div>`;
    return;
  }
  container.innerHTML = `
    <div class="card table-wrap">
      <table class="data-table">
        <thead><tr>
          <th>#</th><th>Name</th><th>Biography</th><th>Added</th>
        </tr></thead>
        <tbody>
          ${directors.map((d, i) => `
            <tr>
              <td class="table-num">${String(i + 1).padStart(2, '0')}</td>
              <td><strong>${d.name}</strong></td>
              <td class="table-muted">${d.bio || '—'}</td>
              <td class="table-muted">${d.created_at ? new Date(d.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function openAddDirectorModal() {
  createModal('director-modal', 'Add Director', `
    <div class="form-group"><label class="form-label">Full Name *</label>
      <input class="form-input" id="d-name" placeholder="Christopher Nolan" /></div>
    <div class="form-group"><label class="form-label">Biography</label>
      <textarea class="form-input form-textarea" id="d-bio" rows="4" placeholder="Short biography…"></textarea></div>
  `, async (overlay) => {
    const name = overlay.querySelector('#d-name').value.trim();
    if (!name) { toast('Name is required', 'error'); return; }
    try {
      await directorsAPI.create({ name, bio: overlay.querySelector('#d-bio').value.trim() });
      closeModal('director-modal');
      toast(`"${name}" added!`);
      loadDirectors();
    } catch(e) { toast(e.message, 'error'); }
  }, 'Add Director');
}
