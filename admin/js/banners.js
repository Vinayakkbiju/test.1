/**
 * KEY WEAR Admin — Banners & Homepage CMS Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  let bannersCache = [];

  function openBannerModal(banner) {
    const b = banner || {};
    document.getElementById('ban-modal-title').textContent = b.id ? 'Edit Banner' : 'New Banner';
    document.getElementById('b-id').value = b.id || '';
    document.getElementById('b-title').value = b.title || '';
    document.getElementById('b-subtitle').value = b.subtitle || '';
    document.getElementById('b-desktop').value = b.desktop_image_url || '';
    document.getElementById('b-mobile').value = b.mobile_image_url || '';
    document.getElementById('b-btn-text').value = b.button_text || '';
    document.getElementById('b-btn-url').value = b.button_url || '';
    document.getElementById('b-status').value = b.status || 'draft';
    document.getElementById('b-order').value = b.display_order || 1;
    document.getElementById('b-start').value = b.start_at ? b.start_at.slice(0, 16) : '';
    document.getElementById('b-end').value = b.end_at ? b.end_at.slice(0, 16) : '';
    document.getElementById('banner-modal').hidden = false;
  }

  async function loadBanners() {
    const mount = document.getElementById('banners-mount');
    const res = await API.get('/api/admin/banners');
    bannersCache = res.items || [];
    if (!bannersCache.length) {
      mount.innerHTML = '<div class="empty-state">No banners created yet. Click "+ New Banner" to add one.</div>';
      return;
    }
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Preview</th><th>Headline</th><th>Order</th><th>Schedule</th><th>Status</th><th style="text-align:right;">Actions</th></tr></thead>
      <tbody>${bannersCache.map((b) => {
        const badge = b.status === 'published' ? 'success' : b.status === 'draft' ? 'warning' : 'neutral';
        const imgSrc = b.desktop_image_url.startsWith('/') || b.desktop_image_url.startsWith('http') ? b.desktop_image_url : '/' + b.desktop_image_url;
        return `<tr>
          <td><img src="${esc(imgSrc)}" alt="" style="width:96px;height:48px;object-fit:cover;border-radius:6px;"></td>
          <td><strong>${esc(b.title)}</strong><br><span style="font-size:12px;color:var(--text-muted);">${esc(b.subtitle)}</span></td>
          <td>${b.display_order}</td>
          <td style="font-size:12px;">${b.start_at ? esc(b.start_at.slice(0, 10)) : 'Immediate'} → ${b.end_at ? esc(b.end_at.slice(0, 10)) : 'No end'}</td>
          <td><span class="badge badge--${badge}">${esc(b.status)}</span></td>
          <td style="text-align:right;white-space:nowrap;">
            <button type="button" class="btn btn--secondary btn--sm" data-edit-ban="${esc(b.id)}">Edit</button>
            ${b.status !== 'published'
              ? `<button type="button" class="btn btn--primary btn--sm" data-pub-ban="${esc(b.id)}">Publish</button>`
              : `<button type="button" class="btn btn--secondary btn--sm" data-dis-ban="${esc(b.id)}">Disable</button>`}
            <button type="button" class="btn btn--danger btn--sm" data-del-ban="${esc(b.id)}">Delete</button>
          </td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;

    mount.querySelectorAll('[data-edit-ban]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = bannersCache.find((x) => x.id === btn.dataset.editBan);
        if (b) openBannerModal(b);
      });
    });
    mount.querySelectorAll('[data-pub-ban]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await API.post('/api/admin/banners/' + encodeURIComponent(btn.dataset.pubBan) + '/publish', {});
        UI.toast('Banner published');
        loadBanners();
      });
    });
    mount.querySelectorAll('[data-dis-ban]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await API.post('/api/admin/banners/' + encodeURIComponent(btn.dataset.disBan) + '/disable', {});
        UI.toast('Banner disabled');
        loadBanners();
      });
    });
    mount.querySelectorAll('[data-del-ban]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!global.confirm('Delete this banner?')) return;
        await API.del('/api/admin/banners/' + encodeURIComponent(btn.dataset.delBan));
        UI.toast('Banner deleted');
        loadBanners();
      });
    });
  }

  async function loadSections() {
    const mount = document.getElementById('sections-mount');
    const res = await API.get('/api/admin/homepage-sections');
    const items = res.items || [];
    if (!items.length) {
      mount.innerHTML = '<div class="empty-state">No homepage sections configured.</div>';
      return;
    }
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Type</th><th>Title &amp; Subtitle</th><th>Active</th><th style="text-align:right;">Save</th></tr></thead>
      <tbody>${items.map((s) => `
        <tr data-sec-row="${esc(s.id)}">
          <td><input type="number" class="field__input" data-f="display_order" value="${s.display_order}" style="width:70px;"></td>
          <td><code>${esc(s.section_type)}</code></td>
          <td>
            <input type="text" class="field__input" data-f="title" value="${esc(s.title)}" style="margin-bottom:6px;">
            <input type="text" class="field__input" data-f="subtitle" value="${esc(s.subtitle || '')}">
          </td>
          <td><input type="checkbox" data-f="is_active"${s.is_active ? ' checked' : ''}></td>
          <td style="text-align:right;"><button type="button" class="btn btn--secondary btn--sm" data-save-sec="${esc(s.id)}">Update</button></td>
        </tr>`).join('')}</tbody>
    </table></div>`;

    mount.querySelectorAll('[data-save-sec]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveSec;
        const row = mount.querySelector(`[data-sec-row="${id}"]`);
        await API.put('/api/admin/homepage-sections/' + encodeURIComponent(id), {
          display_order: parseInt(row.querySelector('[data-f="display_order"]').value, 10) || 0,
          title: row.querySelector('[data-f="title"]').value.trim(),
          subtitle: row.querySelector('[data-f="subtitle"]').value.trim(),
          is_active: row.querySelector('[data-f="is_active"]').checked
        });
        UI.toast('Homepage section updated');
        loadSections();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('banners', 'Banners & Homepage CMS');
    loadBanners();
    loadSections();

    document.getElementById('new-banner-btn').addEventListener('click', () => openBannerModal(null));
    document.getElementById('ban-modal-close').addEventListener('click', () => {
      document.getElementById('banner-modal').hidden = true;
    });

    ['b-desktop-file', 'b-mobile-file'].forEach((fileId) => {
      document.getElementById(fileId).addEventListener('change', async function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const up = await API.uploadImage(file, 'banners');
          const targetId = fileId === 'b-desktop-file' ? 'b-desktop' : 'b-mobile';
          document.getElementById(targetId).value = up.asset.public_url;
          UI.toast('Banner image uploaded to R2');
        } catch (err) {
          UI.toast(err.message, true);
        }
      });
    });

    document.getElementById('banner-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const id = document.getElementById('b-id').value;
      const payload = {
        title: document.getElementById('b-title').value.trim(),
        subtitle: document.getElementById('b-subtitle').value.trim(),
        desktop_image_url: document.getElementById('b-desktop').value.trim(),
        mobile_image_url: document.getElementById('b-mobile').value.trim(),
        button_text: document.getElementById('b-btn-text').value.trim(),
        button_url: document.getElementById('b-btn-url').value.trim(),
        status: document.getElementById('b-status').value,
        display_order: parseInt(document.getElementById('b-order').value, 10) || 1,
        start_at: document.getElementById('b-start').value ? new Date(document.getElementById('b-start').value).toISOString() : null,
        end_at: document.getElementById('b-end').value ? new Date(document.getElementById('b-end').value).toISOString() : null
      };
      try {
        if (id) await API.put('/api/admin/banners/' + encodeURIComponent(id), payload);
        else await API.post('/api/admin/banners', payload);
        document.getElementById('banner-modal').hidden = true;
        UI.toast('Banner saved');
        loadBanners();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });

    document.getElementById('new-section-btn').addEventListener('click', async function () {
      const type = global.prompt('Section type (hero_banner, featured_product, featured_collection, category_discovery, promotional_section, brand_information, faq_preview):', 'promotional_section');
      if (!type) return;
      const title = global.prompt('Section title:');
      if (!title) return;
      try {
        await API.post('/api/admin/homepage-sections', { section_type: type.trim(), title: title.trim(), is_active: true });
        UI.toast('Section added');
        loadSections();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });
  });
})(window);
