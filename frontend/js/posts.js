/* ==========================================================================
   CodeAlpha Social — posts.js
   Shared renderers (post card, grid item, user row) + create-post page
   + post-details page (view, edit caption, delete, likes modal).
   ========================================================================== */

'use strict';

/* =========================  Shared renderers  ========================= */

const CARender = (() => {

  function authorBlock(post, opts = {}) {
    const author = post.author || {};
    const name = author.full_name || author.username || '';
    const timeLabel = opts.fullTime
      ? `${escapeHtml(timeAgo(post.created_at))}`
      : escapeHtml(timeAgo(post.created_at));
    return `
      <div class="post-header">
        <img class="avatar ${opts.detail ? 'avatar-lg' : ''}"
             src="${avatarSrc(author.avatar, name)}"
             data-username="${escapeHtml(author.username || '')}" alt="${escapeHtml(name)}">
        <div class="author-info" data-username="${escapeHtml(author.username || '')}">
          <strong>${escapeHtml(name)}</strong>
          <div class="sub"><b>@${escapeHtml(author.username || '')}</b>
            <span class="dot">·</span> <time datetime="${escapeHtml(post.created_at)}">${timeLabel}</time>
          </div>
        </div>
        ${post.can_edit ? menuBlock(post.id) : ''}
      </div>`;
  }

  function menuBlock(postId) {
    return `
      <div class="more-menu-wrap">
        <button type="button" class="more-btn" data-menu-btn aria-label="Post options">⋯</button>
        <div class="post-menu hidden" data-post-id="${postId}">
          <button type="button" class="dropdown-item" data-action="view" data-post-id="${postId}">${Icons.eye()} View post</button>
          <button type="button" class="dropdown-item" data-action="edit" data-post-id="${postId}">${Icons.edit()} Edit caption</button>
          <button type="button" class="dropdown-item danger" data-action="delete" data-post-id="${postId}">${Icons.trash()} Delete post</button>
        </div>
      </div>`;
  }

  function imageBlock(post) {
    return `
      <div class="post-image-wrap">
        <img class="post-image" src="${absUrl(post.image)}" alt="Post image" loading="lazy">
        <div class="big-heart"></div>
      </div>`;
  }

  function bodyBlock(post, opts = {}) {
    const likedClass = post.is_liked ? 'liked' : '';
    const likesText = post.likes_count === 1 ? '1 like' : `${post.likes_count} likes`;
    const commentsText = post.comments_count === 1 ? '1 comment' : `${post.comments_count} comments`;
    const loggedIn = CAAuth.isLoggedIn();
    return `
      <div class="post-body">
        <div class="post-actions">
          <button type="button" class="action-btn like-btn ${likedClass}"
                  data-post-id="${post.id}" data-liked="${post.is_liked ? 'true' : 'false'}"
                  ${loggedIn ? '' : 'data-guest="true"'}>
            <span class="like-ic">${Icons.heart(post.is_liked)}</span>
            <span class="action-label">${post.is_liked ? 'Liked' : 'Like'}</span>
          </button>
          <button type="button" class="action-btn comment-focus-btn" data-post-id="${post.id}">
            ${Icons.comment()}
            <span class="action-label">Comment</span>
          </button>
        </div>
        <div class="likes-line" ${opts.detail ? 'data-likers="true" style="cursor:pointer"' : ''}>
          <span class="likes-count" style="display:none">${post.likes_count}</span>
          <span class="likes-text">${escapeHtml(likesText)}</span>
        </div>
        <div class="caption-line">
          <span class="caption-author" data-username="${escapeHtml((post.author || {}).username || '')}">@${escapeHtml((post.author || {}).username || '')}</span>
          ${highlightTags(escapeHtml(post.caption || ''))}
        </div>
        <button type="button" class="view-comments" data-post-id="${post.id}">
          View all ${post.comments_count} comment${post.comments_count === 1 ? '' : 's'}
        </button>
        <div class="post-time">${escapeHtml(formatDate(post.created_at))}</div>
      </div>`;
  }

  function inlineCommentBar(post) {
    if (!CAAuth.isLoggedIn()) return '';
    return `
      <div class="inline-comment-bar">
        <input type="text" maxlength="1000" placeholder="Add a comment…" aria-label="Add a comment">
        <button type="button" class="post-comment-btn" data-post-id="${post.id}">Post</button>
      </div>`;
  }

  /** Standard feed / search post card */
  function renderPostCard(post, opts = {}) {
    return `
      <article class="post-card ${opts.detail ? 'post-detail-card' : ''}" data-post-id="${post.id}">
        ${authorBlock(post, opts)}
        ${imageBlock(post)}
        ${bodyBlock(post, opts)}
        ${opts.inlineComments !== false && !opts.detail ? inlineCommentBar(post) : ''}
      </article>`;
  }

  /** Grid thumbnail for profile pages */
  function renderPostGridItem(post) {
    return `
      <div class="grid-item" data-post-id="${post.id}">
        <img src="${absUrl(post.image)}" alt="Post by ${(post.author || {}).username || ''}" loading="lazy">
        <div class="grid-overlay">
          <span>${Icons.heart(true)} ${post.likes_count}</span>
          <span>${Icons.comment()} ${post.comments_count}</span>
        </div>
      </div>`;
  }

  /** Horizontal user row (search results, trending) */
  function renderUserRow(user) {
    return CAFollows.renderUserRow(user);
  }

  return { renderPostCard, renderPostGridItem, renderUserRow };
})();

window.CARender = CARender;

/* =========================  Card interactions (delegated)  ========================= */

document.addEventListener('click', async (e) => {
  /* author / username navigation */
  const authorInfo = e.target.closest('.author-info, .caption-author, .bubble-head b');
  if (authorInfo && authorInfo.dataset.username) {
    window.location.href = `profile.html?username=${encodeURIComponent(authorInfo.dataset.username)}`;
    return;
  }
  const headerAvatar = e.target.closest('img.avatar[data-username]');
  if (headerAvatar && headerAvatar.dataset.username) {
    window.location.href = `profile.html?username=${encodeURIComponent(headerAvatar.dataset.username)}`;
    return;
  }

  /* post options menu toggle */
  const menuBtn = e.target.closest('[data-menu-btn]');
  if (menuBtn) {
    const menu = menuBtn.parentElement.querySelector('.post-menu');
    if (menu) menu.classList.toggle('hidden');
    return;
  }

  /* menu actions */
  const menuAction = e.target.closest('.post-menu .dropdown-item');
  if (menuAction) {
    const postId = menuAction.dataset.postId;
    const action = menuAction.dataset.action;
    menuAction.closest('.post-menu').classList.add('hidden');
    if (action === 'view') {
      window.location.href = `post-details.html?id=${postId}`;
    } else if (action === 'edit') {
      window.location.href = `post-details.html?id=${postId}&edit=1`;
    } else if (action === 'delete') {
      await deletePostFlow(postId);
    }
    return;
  }

  /* likes-line opens likers modal on detail page */
  const likersLine = e.target.closest('[data-likers]');
  if (likersLine) {
    const card = likersLine.closest('[data-post-id]');
    if (card) await showLikers(card.dataset.postId);
    return;
  }

  /* comment focus button */
  const focusBtn = e.target.closest('.comment-focus-btn');
  if (focusBtn) {
    const card = focusBtn.closest('.post-card, .post-detail-card');
    const bar = card && (card.querySelector('.inline-comment-bar input') ||
                         document.getElementById('comment-input'));
    if (bar) { bar.focus(); bar.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else if (card) window.location.href = `post-details.html?id=${card.dataset.postId}`;
    return;
  }

  /* view-all-comments */
  const viewBtn = e.target.closest('.view-comments');
  if (viewBtn && viewBtn.dataset.postId) {
    window.location.href = `post-details.html?id=${viewBtn.dataset.postId}`;
    return;
  }

  /* grid item -> details */
  const gridItem = e.target.closest('.grid-item');
  if (gridItem && gridItem.dataset.postId) {
    window.location.href = `post-details.html?id=${gridItem.dataset.postId}`;
    return;
  }
});

async function deletePostFlow(postId) {
  const ok = await confirmDialog({
    title: 'Delete this post?',
    message: 'The post, its likes and comments will be permanently removed.',
    confirmText: 'Delete',
    danger: true,
  });
  if (!ok) return;
  try {
    await apiFetch(`/api/posts/${postId}/delete/`, { method: 'DELETE' });
    toast('Post deleted.', 'success');
    document.querySelectorAll(`[data-post-id="${postId}"]`).forEach((el) => {
      if (el.classList.contains('post-card') || el.classList.contains('grid-item') ||
          el.classList.contains('post-detail-card')) el.remove();
    });
    if (document.querySelector('.post-detail-card') === null &&
        window.location.pathname.endsWith('post-details.html')) {
      setTimeout(() => { window.location.href = 'feed.html'; }, 600);
    }
  } catch (err) {
    toast(err.message || 'Could not delete post.', 'error');
  }
}

async function showLikers(postId) {
  await CAFollows.showUsersModal('Liked by', `/api/posts/${postId}/likes/`);
}

/* =========================  Create post page  ========================= */

(function initCreatePostPage() {
  const form = document.getElementById('create-post-form');
  if (!form) return;
  if (!CAAuth.requireAuth()) return;

  const input = document.getElementById('post-image-input');
  const dropzone = document.getElementById('dropzone');
  const previewWrap = document.getElementById('image-preview-wrap');
  const preview = document.getElementById('image-preview');
  const removeBtn = document.getElementById('remove-image-btn');
  const caption = document.getElementById('post-caption');
  const counter = document.getElementById('caption-counter');
  const submitBtn = document.getElementById('create-post-submit');
  const MAX_MB = 5;
  const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  let selectedFile = null;

  // seed the create box avatar
  const me = CAAuth.getUser() || {};
  const meName = [me.first_name, me.last_name].filter(Boolean).join(' ') || me.username || '';
  const myAvatar = document.querySelector('#navbar .avatar, #sidebar-user-avatar');
  if (myAvatar && !myAvatar.src) {
    myAvatar.src = avatarSrc((me.profile || {}).avatar, meName);
  }

  function setFile(file) {
    const errBox = document.getElementById('err-image');
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      errBox.textContent = 'Unsupported file type. Use JPG, PNG, WebP or GIF.';
      errBox.classList.remove('hidden');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      errBox.textContent = `Image is too large (max ${MAX_MB} MB).`;
      errBox.classList.remove('hidden');
      return;
    }
    errBox.classList.add('hidden');
    selectedFile = file;
    preview.src = URL.createObjectURL(file);
    previewWrap.classList.remove('hidden');
    dropzone.classList.add('hidden');
    submitBtn.disabled = false;
  }

  function clearFile() {
    selectedFile = null;
    previewWrap.classList.add('hidden');
    dropzone.classList.remove('hidden');
    input.value = '';
    submitBtn.disabled = true;
  }

  dropzone.addEventListener('click', () => input.click());
  input.addEventListener('change', () => setFile(input.files[0]));
  removeBtn.addEventListener('click', clearFile);

  ['dragover', 'dragenter'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.remove('dragover'); }));
  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) setFile(file);
  });

  caption.addEventListener('input', () => {
    counter.textContent = `${caption.value.length} / 2200`;
    counter.classList.toggle('over', caption.value.length > 2200);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showAlert('create-alert', 'Please choose an image for your post.');
      return;
    }
    const fd = new FormData();
    fd.append('image', selectedFile);
    fd.append('caption', caption.value.trim());

    setBtnLoading(submitBtn, true, 'Publishing…');
    try {
      await apiFetch('/api/posts/create/', { method: 'POST', formData: fd });
      toast('Post published! 🎉', 'success');
      setTimeout(() => { window.location.href = 'feed.html'; }, 700);
    } catch (err) {
      setBtnLoading(submitBtn, false);
      showAlert('create-alert', err.message || 'Could not create the post.');
    }
  });
})();

/* =========================  Post details page  ========================= */

(function initPostDetailsPage() {
  const container = document.getElementById('post-detail-container');
  if (!container || !window.location.pathname.endsWith('post-details.html')) return;

  const postId = qs('id');
  const wantsEdit = qs('edit') === '1';

  if (!postId) {
    container.innerHTML = emptyStateHTML({
      icon: Icons.imageEmpty(),
      title: 'Post not found',
      text: 'No post id was provided.',
      actionHTML: '<a class="btn btn-primary" href="feed.html">Back to feed</a>',
    });
    return;
  }

  async function loadPost() {
    container.innerHTML = `<div class="spinner center"></div>`;
    try {
      const data = await apiFetch(`/api/posts/${postId}/`);
      const post = data.post;
      container.innerHTML = CARender.renderPostCard(post, { detail: true, inlineComments: false });

      // comments section
      const commentsData = await apiFetch(`/api/posts/${postId}/comments/?page_size=50`);
      CAComments.initDetail(post.id, commentsData.results || []);

      if (wantsEdit) startCaptionEdit(post);
    } catch (err) {
      container.innerHTML = err.status === 404
        ? emptyStateHTML({
            icon: Icons.imageEmpty(),
            title: 'Post not found',
            text: 'This post may have been deleted.',
            actionHTML: '<a class="btn btn-primary" href="feed.html">Back to feed</a>',
          })
        : emptyStateHTML({
            icon: Icons.alert(),
            title: 'Something went wrong',
            text: err.message,
            actionHTML: '<a class="btn btn-primary" href="feed.html">Back to feed</a>',
          });
    }
  }

  function startCaptionEdit(post) {
    const card = container.querySelector('.post-detail-card');
    if (!card || !post.can_edit) return;
    const captionLine = card.querySelector('.caption-line');
    if (!captionLine || captionLine.querySelector('textarea')) return;
    captionLine.innerHTML = `
      <div class="caption-edit-box">
        <textarea class="form-control" maxlength="2200">${escapeHtml(post.caption || '')}</textarea>
        <div class="edit-actions">
          <button type="button" class="btn btn-primary btn-sm save-caption-btn">Save caption</button>
          <button type="button" class="btn btn-light btn-sm cancel-caption-btn">Cancel</button>
        </div>
      </div>`;
    captionLine.querySelector('textarea').focus();

    card.querySelector('.save-caption-btn').addEventListener('click', async () => {
      const value = captionLine.querySelector('textarea').value.trim();
      const fd = new FormData();
      fd.append('caption', value);
      const saveBtn = card.querySelector('.save-caption-btn');
      setBtnLoading(saveBtn, true, 'Saving…');
      try {
        const data = await apiFetch(`/api/posts/${post.id}/update/`, { method: 'PUT', formData: fd });
        container.innerHTML = CARender.renderPostCard(data.post, { detail: true, inlineComments: false });
        const commentsData = await apiFetch(`/api/posts/${post.id}/comments/?page_size=50`);
        CAComments.initDetail(post.id, commentsData.results || []);
        toast('Caption updated.', 'success');
        window.history.replaceState({}, '', `post-details.html?id=${post.id}`);
      } catch (err) {
        setBtnLoading(saveBtn, false, 'Save caption');
        toast(err.message || 'Could not update caption.', 'error');
      }
    });
    card.querySelector('.cancel-caption-btn').addEventListener('click', () => {
      window.location.href = `post-details.html?id=${post.id}`;
    });
  }

  // "Edit caption" from the detail card menu (same page)
  container.addEventListener('click', (e) => {
    const editAction = e.target.closest('.post-menu .dropdown-item[data-action="edit"]');
    if (!editAction) return;
    editAction.closest('.post-menu').classList.add('hidden');
    const card = container.querySelector('.post-detail-card');
    if (card && card.dataset.postId) {
      apiFetch(`/api/posts/${card.dataset.postId}/`)
        .then((data) => startCaptionEdit(data.post))
        .catch(() => toast('Could not load the post for editing.', 'error'));
    }
  });

  loadPost();
})();
