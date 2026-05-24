import { profileAPI, activitiesAPI } from '../api.js';
import { toast } from '../toast.js';
import { store } from '../store.js';
import { clearToken } from '../api.js';
import { navigate } from '../router.js';

export async function renderProfile() {
  document.getElementById('root').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">My <span class="accent">Profile</span></h1>
          <p class="page-subtitle">Account information and activity</p>
        </div>
      </div>
      <div class="profile-layout">
        <div id="profile-card-wrap"><div class="loader"><div class="spinner"></div></div></div>
        <div id="activity-wrap"><div class="loader"><div class="spinner"></div></div></div>
      </div>
    </div>`;

  const [profileData, activityData] = await Promise.all([
    profileAPI.get().catch(() => null),
    activitiesAPI.getAll().catch(() => ({ activities: [] })),
  ]);

  if (!profileData) { toast('Failed to load profile', 'error'); return; }

  const u = profileData.data || {};
  const activities = activityData.activities || [];
  const initials = (u.username || 'U').charAt(0).toUpperCase();

  document.getElementById('profile-card-wrap').innerHTML = `
    <div class="profile-card card">
      <div class="profile-avatar">${initials}</div>
      <div class="profile-name">${u.username || '—'}</div>
      <span class="badge badge--accent">${u.role || 'user'}</span>

      <div class="profile-details">
        <div class="profile-detail">
          <span class="profile-detail__label">User ID</span>
          <span class="profile-detail__value mono">#${u.id || '—'}</span>
        </div>
        <div class="profile-detail">
          <span class="profile-detail__label">Joined</span>
          <span class="profile-detail__value">${u.created_at ? new Date(u.created_at).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}) : '—'}</span>
        </div>
        <div class="profile-detail">
          <span class="profile-detail__label">Role</span>
          <span class="profile-detail__value">${u.role || 'user'}</span>
        </div>
      </div>

      <button class="btn btn--danger" id="logout-profile-btn" style="margin-top:24px;width:100%">Sign Out</button>
    </div>`;

  document.getElementById('logout-profile-btn').addEventListener('click', () => {
    clearToken();
    store.setState({ user: null });
    navigate('auth');
  });

  document.getElementById('activity-wrap').innerHTML = `
    <div class="card">
      <h3 class="section-title" style="margin-bottom:16px">Recent Activity <span class="badge">${activities.length}</span></h3>
      ${activities.length === 0
        ? `<div class="empty-state empty-state--small"><div class="empty-state__icon">📊</div><p>No activity recorded yet</p></div>`
        : `<div class="activity-list">
            ${activities.slice(0, 20).map(a => `
              <div class="activity-item">
                <span class="activity-item__action">${formatAction(a.action, a.movie_title)}</span>
                <span class="activity-item__time">${formatTime(a.timestamp)}</span>
              </div>`).join('')}
           </div>`}
    </div>`;
}

function formatAction(action, movieTitle) {
  const name = movieTitle ? `<span class="activity-item__movie">"${movieTitle}"</span>` : '';
  const map = {
    viewed_movies_list:     `👀 Viewed movies list`,
    viewed_movie:           `🎬 Watched movie ${name}`,
    created_movie:          `➕ Added movie ${name}`,
    updated_movie:          `✏️ Edited movie ${name}`,
    deleted_movie:          `🗑️ Deleted movie ${name}`,
    searched_movies:        `🔍 Searched: ${name}`,
    added_to_watchlist:     `📋 Added to watchlist ${name}`,
    removed_from_watchlist: `❌ Removed from watchlist ${name}`,
    created_genre:          `🏷️ Added genre ${name}`,
    created_director:       `🎬 Added director ${name}`,
    viewed_reviews:         `💬 Viewed reviews for ${name}`,
    created_review:         `⭐ Left a review for ${name}`,
  };
  return map[action] || `${action} ${name}`;
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
