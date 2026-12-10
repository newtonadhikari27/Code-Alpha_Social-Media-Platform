/* ==========================================================================
   CodeAlpha Social — auth.js (login & register pages)
   ========================================================================== */

'use strict';

/* This file only executes behavior on login.html / register.html; every
   block is guarded by the presence of its form element. */

/* ---------- Password visibility toggles ---------- */
document.querySelectorAll('#toggle-password').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.style.color = show ? 'var(--primary-600)' : '';
  });
});

/* ---------- Login ---------- */
const loginForm = document.getElementById('login-form');
if (loginForm) {
  CAAuth.requireGuest(); // redirects to feed.html when already logged in

  const fillBtn = document.getElementById('fill-demo');
  if (fillBtn) {
    fillBtn.addEventListener('click', () => {
      document.getElementById('login-username').value = 'alice_johnson';
      document.getElementById('login-password').value = 'Alpha@2026';
    });
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('login-alert');

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    if (!username || !password) {
      showAlert('login-alert', 'Please enter your username/email and password.');
      return;
    }

    const submitBtn = document.getElementById('login-submit');
    setBtnLoading(submitBtn, true, 'Logging in…');
    try {
      const data = await apiFetch('/api/auth/login/', {
        method: 'POST',
        body: { username, password },
        auth: false,
      });
      CAAuth.saveSession(data.access, data.refresh, data.user);
      toast('Welcome back, ' + ((data.user.first_name || data.user.username) || '') + '!', 'success');
      window.location.href = 'feed.html';
    } catch (err) {
      setBtnLoading(submitBtn, false);
      showAlert('login-alert', err.message || 'Invalid credentials. Please try again.');
    }
  });
}

/* ---------- Register ---------- */
const registerForm = document.getElementById('register-form');
if (registerForm) {
  CAAuth.requireGuest(); // redirects to feed.html when already logged in

  function setFieldError(field, message) {
    const box = document.getElementById('err-' + field);
    const input = document.getElementById('reg-' + field);
    if (box) {
      box.textContent = message;
      box.classList.toggle('hidden', !message);
    }
    if (input) input.classList.toggle('invalid', !!message);
  }

  const watched = ['username', 'email', 'password', 'password2'];
  watched.forEach((field) => {
    const input = document.getElementById('reg-' + field);
    if (input) input.addEventListener('input', () => setFieldError(field, ''));
  });

  function clientValidate(payload) {
    let ok = true;
    if (!/^\w{3,}$/.test(payload.username)) {
      setFieldError('username', 'Username must be at least 3 characters: letters, numbers, underscore.');
      ok = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setFieldError('email', 'Please enter a valid email address.');
      ok = false;
    }
    if (payload.password.length < 8) {
      setFieldError('password', 'Password must be at least 8 characters long.');
      ok = false;
    } else if (/^\d+$/.test(payload.password)) {
      setFieldError('password', 'Password cannot be entirely numeric.');
      ok = false;
    }
    if (payload.password !== payload.password2) {
      setFieldError('password2', 'Passwords do not match.');
      ok = false;
    }
    return ok;
  }

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('register-alert');

    const payload = {
      username: document.getElementById('reg-username').value.trim().toLowerCase(),
      email: document.getElementById('reg-email').value.trim().toLowerCase(),
      first_name: document.getElementById('reg-first-name').value.trim(),
      last_name: document.getElementById('reg-last-name').value.trim(),
      password: document.getElementById('reg-password').value,
      password2: document.getElementById('reg-password2').value,
    };

    if (!clientValidate(payload)) return;

    const submitBtn = document.getElementById('register-submit');
    setBtnLoading(submitBtn, true, 'Creating account…');
    try {
      const data = await apiFetch('/api/auth/register/', {
        method: 'POST',
        body: payload,
        auth: false,
      });
      CAAuth.saveSession(data.access, data.refresh, data.user);
      toast('Account created — welcome to CodeAlpha Social!', 'success');
      window.location.href = 'feed.html';
    } catch (err) {
      setBtnLoading(submitBtn, false);
      // Map server field errors onto the form
      const fields = err.data || {};
      let shownInline = false;
      for (const field of watched) {
        if (fields[field]) {
          const msg = Array.isArray(fields[field]) ? fields[field][0] : String(fields[field]);
          setFieldError(field, msg.replace(/^(\w+): /, ''));
          shownInline = true;
        }
      }
      if (!shownInline) {
        showAlert('register-alert', err.message || 'Registration failed. Please check your details.');
      } else {
        showAlert('register-alert', 'Please fix the highlighted fields.');
      }
    }
  });
}
