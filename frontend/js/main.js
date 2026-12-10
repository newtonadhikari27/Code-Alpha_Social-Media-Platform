/* ==========================================================================
   CodeAlpha Social — main.js
   Core helpers: API client (JWT + silent refresh), session storage, toasts,
   modals, formatting, icons, navbar / sidebar / bottom-nav rendering.
   ========================================================================== */

'use strict';

/* ---------- Environment ---------- */
const API_BASE = (function () {
  if (window.location.protocol === 'file:') {
    // Opening the HTML files directly from disk: point at the local server.
    return 'http://127.0.0.1:8000';
  }
  // Served by Django itself (development) or same-origin deployment.
  return window.location.origin;
})();

const CAStorageKeys = { access: 'ca_access', refresh: 'ca_refresh', user: 'ca_user' };

/* ---------- Icons ---------- */
const Icons = {
  heart(fill) {
    return fill
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  },
  bigHeart() {
    return '<svg width="110" height="110" viewBox="0 0 24 24" fill="#ff4d6d" stroke="#ff4d6d" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  },
  comment() {
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  },
  home(active) {
    const fill = active ? 'fill="currentColor"' : 'fill="none"';
    return `<svg width="22" height="22" viewBox="0 0 24 24" ${fill} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>`;
  },
  bell(active) {
    const fill = active ? 'fill="currentColor"' : 'fill="none"';
    return `<svg width="22" height="22" viewBox="0 0 24 24" ${fill} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`;
  },
  search() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
  },
  searchBig(active) {
    const fill = active ? 'fill="currentColor"' : 'fill="none"';
    return `<svg width="22" height="22" viewBox="0 0 24 24" ${fill} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
  },
  plus() {
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>';
  },
  user(active) {
    const fill = active ? 'fill="currentColor"' : 'fill="none"';
    return `<svg width="22" height="22" viewBox="0 0 24 24" ${fill} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
  },
  logout() {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>';
  },
  edit() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
  },
  trash() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
  },
  eye() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  },
  check() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  },
  alert() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>';
  },
  info() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
  },
  camera() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  },
  imageEmpty() {
    return '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
  },
  userEmpty() {
    return '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  },
  x() {
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  },
};

/* ---------- Session helpers ---------- */
const CAAuth = {
  isLoggedIn() {
    return !!localStorage.getItem(CAStorageKeys.access);
  },
  getUser() {
    try {
      return JSON.parse(localStorage.getItem(CAStorageKeys.user) || 'null');
    } catch (e) {
      return null;
    }
  },
  getAccess() {
    return localStorage.getItem(CAStorageKeys.access);
  },
  getRefresh() {
    return localStorage.getItem(CAStorageKeys.refresh);
  },
  saveSession(access, refresh, user) {
    if (access) localStorage.setItem(CAStorageKeys.access, access);
    if (refresh) localStorage.setItem(CAStorageKeys.refresh, refresh);
    if (user) localStorage.setItem(CAStorageKeys.user, JSON.stringify(user));
  },
  setAccess(access) {
    localStorage.setItem(CAStorageKeys.access, access);
  },
  setUser(user) {
    localStorage.setItem(CAStorageKeys.user, JSON.stringify(user));
  },
  clearSession() {
    localStorage.removeItem(CAStorageKeys.access);
    localStorage.removeItem(CAStorageKeys.refresh);
    localStorage.removeItem(CAStorageKeys.user);
  },
  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = 'login.html?next=' + encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
      return false;
    }
    return true;
  },
  requireGuest() {
    if (this.isLoggedIn()) {
      window.location.href = 'feed.html';
      return false;
    }
    return true;
  },
  async logout() {
    try {
      await apiFetch('/api/auth/logout/', {
        method: 'POST',
        body: { refresh: this.getRefresh() },
        skipAuthRedirect: true,
      });
    } catch (e) { /* token may already be invalid — still clear locally */ }
    this.clearSession();
    window.location.href = 'login.html';
  },
};

/* ---------- API client with silent token refresh ---------- */
class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data || {};
  }
}

let _refreshing = null;

async function _tryRefresh() {
  const refresh = CAAuth.getRefresh();
  if (!refresh) return false;
  if (!_refreshing) {
    _refreshing = (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refresh }),
        });
        if (!res.ok) return false;
        const data = await res.json();
        CAAuth.setAccess(data.access);
        if (data.refresh) localStorage.setItem(CAStorageKeys.refresh, data.refresh);
        return true;
      } catch (e) {
        return false;
      } finally {
        setTimeout(() => { _refreshing = null; }, 0);
      }
    })();
  }
  return _refreshing;
}

async function apiFetch(path, options = {}) {
  const {
    method = 'GET',
    body = undefined,
    formData = undefined,
    auth = true,
    skipAuthRedirect = false,
  } = options;

  const headers = { Accept: 'application/json' };
  const token = CAAuth.getAccess();
  if (auth && token) headers['Authorization'] = 'Bearer ' + token;

  let payload;
  if (formData) {
    payload = formData; // browser sets multipart boundary
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  async function run() {
    return fetch(API_BASE + path, { method, headers, body: payload });
  }

  let res = await run();

  // Silent refresh on expired access token, then retry once.
  if (res.status === 401 && auth && token) {
    const refreshed = await _tryRefresh();
    if (refreshed) {
      headers['Authorization'] = 'Bearer ' + CAAuth.getAccess();
      res = await fetch(API_BASE + path, { method, headers, body: payload });
    }
  }

  if (res.status === 401 && !skipAuthRedirect) {
    CAAuth.clearSession();
    window.location.href = 'login.html';
    throw new ApiError('Session expired. Please log in again.', 401, {});
  }

  if (res.status === 204) return null;

  let data = null;
  const contentType = res.headers.get('Content-Type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    if (data) {
      if (typeof data.detail === 'string') message = data.detail;
      else if (typeof data.error === 'string') message = data.error;
      else message = flattenFieldErrors(data) || message;
    }
    throw new ApiError(message, res.status, data);
  }
  return data;
}

function flattenFieldErrors(data) {
  // DRF validation errors: {field: ["msg"], ...} (possibly nested)
  const parts = [];
  for (const key of Object.keys(data)) {
    const value = data[key];
    if (Array.isArray(value)) {
      value.forEach((v) => parts.push(
        typeof v === 'string' ? (key === 'detail' || key === 'non_field_errors' ? v : `${prettyKey(key)}: ${v}`) : flattenFieldErrors(v) || ''
      ));
    } else if (typeof value === 'string') {
      parts.push(key === 'detail' || key === 'non_field_errors' ? value : `${prettyKey(key)}: ${value}`);
    } else if (value && typeof value === 'object') {
      parts.push(flattenFieldErrors(value) || '');
    }
  }
  return parts.filter(Boolean).join(' · ');
}

function prettyKey(key) {
  const labels = {
    username: 'Username', email: 'Email', password: 'Password', password2: 'Password confirmation',
    caption: 'Caption', image: 'Image', content: 'Comment', picture: 'Profile picture',
    detail: 'Error', non_field_errors: 'Error', first_name: 'First name', last_name: 'Last name',
  };
  return labels[key] || key;
}

/* ---------- Formatting & escaping ---------- */
function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function highlightTags(escapedText) {
  // Input must already be escaped; wraps #hashtags in styled spans.
  return escapedText.replace(/(^|\s)(#[\p{L}\p{N}_-]+)/gu, '$1<span class="tag">$2</span>');
}

function absUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/.test(url)) return url;
  return API_BASE + url;
}

function timeAgo(iso) {
  const then = new Date(iso);
  const seconds = Math.floor((Date.now() - then.getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const units = [
    [31536000, 'y'], [2592000, 'mo'], [604800, 'w'],
    [86400, 'd'], [3600, 'h'], [60, 'm'],
  ];
  for (const [secs, label] of units) {
    const value = Math.floor(seconds / secs);
    if (value >= 1) return `${value}${label}`;
  }
  return 'now';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function initialsAvatar(name) {
  const clean = (name || '?').trim();
  const initials = clean.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?';
  const hash = [...clean].reduce((a, c) => a + c.charCodeAt(0), 0);
  const palettes = [
    ['#6d5dfc', '#d946ef'], ['#f43f5e', '#fb923c'], ['#10b981', '#3b82f6'],
    ['#f59e0b', '#ef4444'], ['#0ea5e9', '#8b5cf6'], ['#14b8a6', '#22c55e'],
  ];
  const [c1, c2] = palettes[hash % palettes.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>` +
    `</linearGradient></defs><rect width="100" height="100" fill="url(#g)"/>` +
    `<text x="50" y="50" font-family="Arial, sans-serif" font-size="40" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${initials}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function avatarSrc(url, name) {
  return url ? absUrl(url) : initialsAvatar(name);
}

function qs(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/* ---------- Toasts ---------- */
function toast(message, type = 'info', duration = 3200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const icon = type === 'success' ? Icons.check() : type === 'error' ? Icons.alert() : Icons.info();
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="t-ic">${icon}</span><span>${escapeHtml(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 260);
  }, duration);
}

/* ---------- Inline alert box ---------- */
function showAlert(containerId, message, type = 'error') {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.className = `alert alert-${type}`;
  box.innerHTML = `<span style="flex-shrink:0;display:inline-flex">${type === 'error' ? Icons.alert() : Icons.info()}</span><span>${escapeHtml(message)}</span>`;
}

function hideAlert(containerId) {
  const box = document.getElementById(containerId);
  if (box) box.className = 'hidden';
}

/* ---------- Confirm dialog ---------- */
function confirmDialog({ title = 'Are you sure?', message = '', confirmText = 'Confirm', danger = false } = {}) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    if (!root) { resolve(window.confirm(message || title)); return; }
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal" style="max-width:380px">
        <div class="modal-head"><h3>${escapeHtml(title)}</h3>
          <button type="button" class="modal-close" data-act="cancel">${Icons.x()}</button>
        </div>
        <div class="modal-body">
          <p style="font-size:14.5px;color:var(--text-2)">${escapeHtml(message)}</p>
          <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px">
            <button type="button" class="btn btn-light" data-act="cancel">Cancel</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="confirm">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>`;
    function close(result) {
      overlay.remove();
      resolve(result);
    }
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(false);
      const act = e.target.closest('[data-act]');
      if (act) close(act.dataset.act === 'confirm');
    });
    root.appendChild(overlay);
  });
}

/* ---------- Button loading state ---------- */
function setBtnLoading(btn, loading, loadingText) {
  if (!btn) return;
  if (loading) {
    btn.dataset.originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span><span>${escapeHtml(loadingText || 'Working…')}</span>`;
  } else {
    btn.disabled = false;
    if (btn.dataset.originalHtml) btn.innerHTML = btn.dataset.originalHtml;
  }
}

/* ---------- Skeleton renderers ---------- */
function postSkeletonHTML() {
  return `
    <div class="skeleton-card">
      <div class="sk-row">
        <div class="skeleton sk-avatar"></div>
        <div class="sk-lines"><div class="skeleton sk-line w40"></div><div class="skeleton sk-line w60"></div></div>
      </div>
      <div class="skeleton sk-media"></div>
      <div class="sk-row"><div class="sk-lines"><div class="skeleton sk-line w60"></div><div class="skeleton sk-line w40"></div></div></div>
    </div>`;
}

/* ---------- Navigation rendering ---------- */
function brandHTML() {
  return `
    <a class="brand" href="feed.html">
      <span class="brand-logo">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M13 2 5 13h5l-1.5 9L19 9.5h-5.5L13 2z" fill="currentColor"/></svg>
      </span>
      <span class="brand-name">CodeAlpha<span class="grad-text">Social</span></span>
    </a>`;
}

function renderNavbar(activePage) {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const logged = CAAuth.isLoggedIn();
  const user = CAAuth.getUser() || {};
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || '';

  navbar.innerHTML = `
    <div class="navbar-inner">
      ${brandHTML()}
      <form class="nav-search" id="nav-search-form" action="search.html" method="get">
        <span class="search-ic">${Icons.search()}</span>
        <input type="search" name="q" placeholder="Search people and posts…" value="${escapeHtml(qs('q') || '')}" aria-label="Search">
      </form>
      <div class="nav-actions">
        <a class="nav-icon-btn ${activePage === 'feed' ? 'active' : ''}" href="feed.html" title="Home">${Icons.home(activePage === 'feed')}</a>
        <a class="nav-icon-btn" href="create-post.html" title="Create post">${Icons.plus()}</a>
        <a class="nav-icon-btn" href="notifications.html" title="Notifications" style="position:relative">
          ${Icons.bell(activePage === 'notifications')}
          <span class="nav-badge hidden" id="nav-notif-badge">0</span>
        </a>
        ${logged ? `
          <button class="nav-avatar-btn" id="nav-user-btn" type="button" title="Account">
            <img class="avatar" alt="Your avatar" id="nav-user-avatar">
          </button>
        ` : `
          <a class="btn btn-primary btn-sm" href="login.html">Log in</a>
        `}
      </div>
    </div>`;

  if (logged) {
    const avatar = document.getElementById('nav-user-avatar');
    if (avatar) {
      const profile = user.profile || {};
      avatar.src = avatarSrc(profile.avatar, name || user.username);
      avatar.onerror = () => { avatar.src = initialsAvatar(name || user.username); };
    }
    const userBtn = document.getElementById('nav-user-btn');
    userBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleDropdown(userDropdownHTML(user, name));
    });
  }

  const searchForm = document.getElementById('nav-search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = searchForm.querySelector('input[name="q"]');
      const term = (input.value || '').trim();
      window.location.href = term ? `search.html?q=${encodeURIComponent(term)}` : 'search.html';
    });
  }
}

function userDropdownHTML(user, name) {
  const profile = user.profile || {};
  return `
    <div class="dropdown" id="nav-dropdown">
      <div class="dropdown-head">
        <strong>${escapeHtml(name || user.username || '')}</strong>
        <span>@${escapeHtml(user.username || '')}</span>
      </div>
      <button class="dropdown-item" data-nav="profile">${Icons.user()} My profile</button>
      <button class="dropdown-item" data-nav="edit">${Icons.edit()} Edit profile</button>
      <button class="dropdown-item danger" data-nav="logout">${Icons.logout()} Log out</button>
    </div>`;
}

function toggleDropdown(html) {
  const existing = document.getElementById('nav-dropdown');
  if (existing) { existing.remove(); return; }
  const navbar = document.getElementById('navbar');
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  navbar.appendChild(wrap.firstElementChild);
  const dropdown = document.getElementById('nav-dropdown');
  dropdown.addEventListener('click', (e) => {
    const item = e.target.closest('[data-nav]');
    if (!item) return;
    const nav = item.dataset.nav;
    if (nav === 'profile') window.location.href = 'profile.html';
    if (nav === 'edit') window.location.href = 'edit-profile.html';
    if (nav === 'logout') CAAuth.logout();
  });
}

/* Close dropdowns & post menus on outside click */
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('nav-dropdown');
  if (dropdown && !e.target.closest('#nav-dropdown') && !e.target.closest('#nav-user-btn')) {
    dropdown.remove();
  }
  const menu = document.querySelector('.post-menu:not(.hidden)');
  if (menu && !e.target.closest('.more-menu-wrap')) {
    menu.classList.add('hidden');
  }
});

function renderSidebar(activePage) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const user = CAAuth.getUser();
  const unread = window.__ca_unread_count;
  sidebar.innerHTML = `
    <button class="sidebar-item ${activePage === 'feed' ? 'active' : ''}" onclick="window.location.href='feed.html'">${Icons.home(activePage === 'feed')} Home</button>
    <button class="sidebar-item ${activePage === 'search' ? 'active' : ''}" onclick="window.location.href='search.html'">${Icons.searchBig(activePage === 'search')} Explore</button>
    <button class="sidebar-item ${activePage === 'notifications' ? 'active' : ''}" onclick="window.location.href='notifications.html'">
      ${Icons.bell(activePage === 'notifications')} Notifications
      ${unread ? `<span class="badge-inline">${unread}</span>` : ''}
    </button>
    <button class="sidebar-item ${activePage === 'create' ? 'active' : ''}" onclick="window.location.href='create-post.html'">${Icons.plus()} Create post</button>
    <button class="sidebar-item ${activePage === 'profile' ? 'active' : ''}" onclick="window.location.href='profile.html'">${Icons.user(activePage === 'profile')} Profile</button>
    <button class="sidebar-item" onclick="CAAuth.logout()">${Icons.logout()} Log out</button>
    ${user ? `
      <div class="sidebar-user" onclick="window.location.href='profile.html'" style="cursor:pointer">
        <img class="avatar" alt="Your avatar" id="sidebar-user-avatar">
        <div style="min-width:0">
          <div class="name">${escapeHtml([user.first_name, user.last_name].filter(Boolean).join(' ') || user.username)}</div>
          <div class="username">@${escapeHtml(user.username || '')}</div>
        </div>
      </div>` : ''}
  `;
  const avatar = document.getElementById('sidebar-user-avatar');
  if (avatar && user) {
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || '';
    avatar.src = avatarSrc((user.profile || {}).avatar, name);
    avatar.onerror = () => { avatar.src = initialsAvatar(name); };
  }
}

function renderBottomNav(activePage) {
  const nav = document.getElementById('bottom-nav');
  if (!nav) return;
  nav.innerHTML = `
    <div class="bottom-nav-inner">
      <a href="feed.html" class="${activePage === 'feed' ? 'active' : ''}" title="Home">${Icons.home(activePage === 'feed')}</a>
      <a href="search.html" class="${activePage === 'search' ? 'active' : ''}" title="Explore">${Icons.searchBig(activePage === 'search')}</a>
      <a href="create-post.html" class="${activePage === 'create' ? 'active' : ''}" title="Create">${Icons.plus()}</a>
      <a href="notifications.html" class="${activePage === 'notifications' ? 'active' : ''}" title="Notifications" style="position:relative">
        ${Icons.bell(activePage === 'notifications')}
        <span class="bn-badge hidden" id="bn-notif-badge">0</span>
      </a>
      <a href="profile.html" class="${activePage === 'profile' ? 'active' : ''}" title="Profile">${Icons.user(activePage === 'profile')}</a>
    </div>`;
}

/* ---------- Notification badge ---------- */
window.__ca_unread_count = 0;

async function refreshNotificationBadge() {
  if (!CAAuth.isLoggedIn()) return;
  try {
    const data = await apiFetch('/api/notifications/unread-count/', { skipAuthRedirect: true });
    window.__ca_unread_count = data.count || 0;
    updateBadges();
  } catch (e) { /* badge is non-critical */ }
}

function updateBadges() {
  const count = window.__ca_unread_count;
  ['nav-notif-badge', 'bn-notif-badge'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 99 ? '99+' : String(count);
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
  // sidebar badge re-render
  const sidebarBadge = document.querySelector('.sidebar-item .badge-inline');
  if (sidebarBadge && count === 0) sidebarBadge.remove();
}

/* ---------- Shared empty state ---------- */
function emptyStateHTML({ icon, title, text, actionHTML = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-ic">${icon}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
      ${actionHTML}
    </div>`;
}

/* ---------- Bootstrap page chrome ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page || '';
  if (document.getElementById('navbar')) renderNavbar(page);
  if (document.getElementById('sidebar')) renderSidebar(page);
  if (document.getElementById('bottom-nav')) renderBottomNav(page);
  refreshNotificationBadge();
});

/* ---------- Globals ---------- */
window.API_BASE = API_BASE;
window.Icons = Icons;
window.CAAuth = CAAuth;
window.apiFetch = apiFetch;
window.ApiError = ApiError;
window.toast = toast;
window.showAlert = showAlert;
window.hideAlert = hideAlert;
window.confirmDialog = confirmDialog;
window.setBtnLoading = setBtnLoading;
window.escapeHtml = escapeHtml;
window.highlightTags = highlightTags;
window.absUrl = absUrl;
window.timeAgo = timeAgo;
window.formatDate = formatDate;
window.avatarSrc = avatarSrc;
window.initialsAvatar = initialsAvatar;
window.qs = qs;
window.postSkeletonHTML = postSkeletonHTML;
window.emptyStateHTML = emptyStateHTML;
window.refreshNotificationBadge = refreshNotificationBadge;
window.updateBadges = updateBadges;
