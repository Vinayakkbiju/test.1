/**
 * KEY WEAR Admin — Settings, Admin User Management & Audit Logs Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  let storeSettingsCache = {};

  async function loadSettings() {
    const res = await API.get('/api/admin/settings');
    storeSettingsCache = res.settings || {};
    const st = storeSettingsCache.store || {};
    document.getElementById('s-name').value = st.storeName || 'KEY WEAR';
    document.getElementById('s-email').value = st.contactEmail || '';
    document.getElementById('s-phone').value = st.supportPhone || '';
    document.getElementById('s-currency').value = st.currency || 'INR';
    document.getElementById('s-symbol').value = st.currencySymbol || '₹';
    document.getElementById('s-threshold').value = st.lowStockThreshold ?? 5;
    document.getElementById('s-announce').value = st.announcementText || '';
  }

  async function loadAdmins() {
    const mount = document.getElementById('admins-mount');
    const res = await API.get('/api/admin/users');
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th><th style="text-align:right;">Actions</th></tr></thead>
      <tbody>${res.items.map((a) => `<tr>
        <td><strong>${esc(a.name)}</strong></td>
        <td>${esc(a.email)}</td>
        <td>
          <select class="field__select" data-role="${esc(a.id)}">
            ${['super_admin', 'product_manager', 'review_moderator', 'content_manager', 'order_manager'].map((r) => `<option value="${r}"${a.role === r ? ' selected' : ''}>${r}</option>`).join('')}
          </select>
        </td>
        <td><span class="badge badge--${a.status === 'active' ? 'success' : 'danger'}">${esc(a.status)}</span></td>
        <td>${UI.formatDate(a.last_login_at)}</td>
        <td style="text-align:right;white-space:nowrap;">
          <button type="button" class="btn btn--secondary btn--sm" data-save-adm="${esc(a.id)}">Save Role</button>
          <button type="button" class="btn btn--secondary btn--sm" data-toggle-adm="${esc(a.id)}" data-status="${esc(a.status)}">${a.status === 'active' ? 'Disable' : 'Enable'}</button>
        </td>
      </tr>`).join('')}</tbody>
    </table></div>`;

    mount.querySelectorAll('[data-save-adm]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveAdm;
        const role = mount.querySelector(`[data-role="${id}"]`).value;
        await API.put('/api/admin/users/' + encodeURIComponent(id), { role });
        UI.toast('Administrator role updated');
        loadAdmins();
      });
    });

    mount.querySelectorAll('[data-toggle-adm]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.toggleAdm;
        const nextStatus = btn.dataset.status === 'active' ? 'disabled' : 'active';
        try {
          await API.put('/api/admin/users/' + encodeURIComponent(id), { status: nextStatus });
          UI.toast('Administrator status updated');
          loadAdmins();
        } catch (err) {
          UI.toast(err.message, true);
        }
      });
    });
  }

  async function loadLogs() {
    const mount = document.getElementById('logs-mount');
    const res = await API.get('/api/admin/activity-logs');
    if (!res.items.length) {
      mount.innerHTML = '<div class="empty-state">No activity logs yet.</div>';
      return;
    }
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Time</th><th>Admin</th><th>Action</th><th>Resource</th><th>Summary</th></tr></thead>
      <tbody>${res.items.map((l) => `<tr>
        <td style="white-space:nowrap;">${UI.formatDate(l.created_at)}</td>
        <td>${esc(l.admin_email)}</td>
        <td><code>${esc(l.action)}</code></td>
        <td>${esc(l.resource_type)}</td>
        <td>${esc(l.summary)}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('settings', 'Store Settings, Admins & Audit Logs');
    loadSettings();
    loadAdmins();
    loadLogs();

    document.getElementById('store-settings-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const nextStore = Object.assign({}, storeSettingsCache.store || {}, {
        storeName: document.getElementById('s-name').value.trim(),
        contactEmail: document.getElementById('s-email').value.trim(),
        supportPhone: document.getElementById('s-phone').value.trim(),
        currency: document.getElementById('s-currency').value.trim(),
        currencySymbol: document.getElementById('s-symbol').value.trim(),
        lowStockThreshold: parseInt(document.getElementById('s-threshold').value || '5', 10),
        announcementText: document.getElementById('s-announce').value.trim()
      });
      await API.put('/api/admin/settings/store', nextStore);
      UI.toast('Store settings saved');
      loadLogs();
    });

    document.getElementById('new-admin-btn').addEventListener('click', async function () {
      const name = global.prompt('Full Name:');
      if (!name) return;
      const email = global.prompt('Email Address:');
      if (!email) return;
      const role = global.prompt('Role (super_admin, product_manager, review_moderator, content_manager, order_manager):', 'product_manager');
      if (!role) return;
      const password = global.prompt('Temporary Password (min 10 chars, upper/lower/digit):');
      if (!password) return;
      try {
        await API.post('/api/admin/users', { name, email, role, password });
        UI.toast('Administrator created');
        loadAdmins();
        loadLogs();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });
  });
})(window);
