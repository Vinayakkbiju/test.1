/**
 * KEY WEAR Admin — Login, Setup & Password Reset Page Controllers
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;

  function showMsg(el, msg, isSuccess) {
    if (!el) return;
    el.hidden = false;
    el.className = 'alert ' + (isSuccess ? 'alert--success' : 'alert--error');
    el.textContent = msg;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const page = document.body.getAttribute('data-auth-page');

    if (page === 'login') {
      try {
        const status = await API.get('/api/admin/setup-status');
        if (status.setupRequired) {
          global.location.href = '/admin/setup.html';
          return;
        }
      } catch {}

      const form = document.getElementById('login-form');
      const alertEl = document.getElementById('login-alert');
      if (form) {
        form.addEventListener('submit', async function (e) {
          e.preventDefault();
          alertEl.hidden = true;
          const btn = document.getElementById('login-submit');
          btn.disabled = true;
          try {
            await API.post('/api/admin/login', {
              email: document.getElementById('login-email').value.trim(),
              password: document.getElementById('login-password').value
            });
            global.location.href = '/admin/dashboard.html';
          } catch (err) {
            showMsg(alertEl, err.message, false);
          } finally {
            btn.disabled = false;
          }
        });
      }
    }

    if (page === 'setup') {
      const form = document.getElementById('setup-form');
      const alertEl = document.getElementById('setup-alert');
      try {
        const status = await API.get('/api/admin/setup-status');
        if (!status.setupRequired) {
          showMsg(alertEl, 'Initial Super Admin has already been provisioned. Setup is disabled.', false);
          if (form) form.hidden = true;
          return;
        }
      } catch {}

      if (form) {
        form.addEventListener('submit', async function (e) {
          e.preventDefault();
          alertEl.hidden = true;
          const btn = document.getElementById('setup-submit');
          btn.disabled = true;
          try {
            await API.post('/api/admin/setup', {
              setupToken: document.getElementById('setup-token').value.trim(),
              name: document.getElementById('setup-name').value.trim(),
              email: document.getElementById('setup-email').value.trim(),
              password: document.getElementById('setup-password').value
            });
            showMsg(alertEl, 'Super Admin created! Redirecting to sign in...', true);
            setTimeout(function () { global.location.href = '/admin/login.html'; }, 1200);
          } catch (err) {
            showMsg(alertEl, err.message, false);
          } finally {
            btn.disabled = false;
          }
        });
      }
    }

    if (page === 'reset') {
      const params = new URLSearchParams(global.location.search);
      const token = params.get('token') || '';
      const reqForm = document.getElementById('reset-request-form');
      const confirmForm = document.getElementById('reset-confirm-form');
      const alertEl = document.getElementById('reset-alert');

      if (token && reqForm && confirmForm) {
        reqForm.hidden = true;
        confirmForm.hidden = false;
        document.getElementById('reset-token').value = token;
      }

      if (reqForm) {
        reqForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          alertEl.hidden = true;
          try {
            const res = await API.post('/api/admin/password-reset/request', {
              email: document.getElementById('reset-email').value.trim()
            });
            let msg = res.message;
            if (res.devResetToken) {
              msg += ' (Dev token: ' + res.devResetToken + ')';
              reqForm.hidden = true;
              confirmForm.hidden = false;
              document.getElementById('reset-token').value = res.devResetToken;
            }
            showMsg(alertEl, msg, true);
          } catch (err) {
            showMsg(alertEl, err.message, false);
          }
        });
      }

      if (confirmForm) {
        confirmForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          alertEl.hidden = true;
          try {
            const res = await API.post('/api/admin/password-reset/confirm', {
              token: document.getElementById('reset-token').value.trim(),
              newPassword: document.getElementById('reset-new-password').value
            });
            showMsg(alertEl, res.message, true);
            setTimeout(function () { global.location.href = '/admin/login.html'; }, 1200);
          } catch (err) {
            showMsg(alertEl, err.message, false);
          }
        });
      }
    }
  });
})(window);
