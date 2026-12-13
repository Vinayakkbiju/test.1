/**
 * KEY WEAR Admin — Pages & Contact Messages Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadPages() {
    const mount = document.getElementById('pages-mount');
    try {
      const res = await API.get('/api/admin/pages');
      mount.innerHTML = res.items.map((p) => `
        <div style="border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:12px;" data-page-row="${esc(p.slug)}">
          <div class="grid-2">
            <div class="field"><label class="field__label">Page Title (${esc(p.slug)})</label><input type="text" class="field__input" data-f="title" value="${esc(p.title)}"></div>
            <div class="field"><label class="field__label">Headline</label><input type="text" class="field__input" data-f="headline" value="${esc(p.content.headline || '')}"></div>
          </div>
          <div class="field"><label class="field__label">Body / Structured JSON</label><textarea class="field__textarea" rows="3" data-f="body">${esc(p.content.body || JSON.stringify(p.content, null, 2))}</textarea></div>
          <button type="button" class="btn btn--secondary btn--sm" data-save-page="${esc(p.slug)}">Save Page</button>
        </div>
      `).join('');

      mount.querySelectorAll('[data-save-page]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const slug = btn.dataset.savePage;
          const row = mount.querySelector(`[data-page-row="${slug}"]`);
          const title = row.querySelector('[data-f="title"]').value.trim();
          const headline = row.querySelector('[data-f="headline"]').value.trim();
          const rawBody = row.querySelector('[data-f="body"]').value.trim();
          let content = { headline, body: rawBody };
          if (rawBody.startsWith('{')) {
            try { content = JSON.parse(rawBody); } catch {}
          }
          await API.put('/api/admin/pages/' + encodeURIComponent(slug), { title, content });
          UI.toast('Page saved');
        });
      });
    } catch (err) {
      mount.innerHTML = `<div class="alert alert--info">Pages module requires Content Manager permission (${esc(err.message)}).</div>`;
    }
  }

  async function loadMessages() {
    const mount = document.getElementById('messages-mount');
    const status = document.getElementById('msg-status').value;
    try {
      const res = await API.get('/api/admin/contact-messages' + (status ? '?status=' + encodeURIComponent(status) : ''));
      if (!res.items.length) {
        mount.innerHTML = '<div class="empty-state">No contact messages yet.</div>';
        return;
      }
      mount.innerHTML = `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>From</th><th>Subject &amp; Message</th><th>Status</th><th>Internal Notes</th><th style="text-align:right;">Save</th></tr></thead>
        <tbody>${res.items.map((m) => `
          <tr data-msg-row="${esc(m.id)}">
            <td><strong>${esc(m.name)}</strong><br><span style="font-size:12px;">${esc(m.email)}</span><br><span style="font-size:11.5px;color:var(--text-muted);">${UI.formatDate(m.created_at)}</span></td>
            <td><strong>${esc(m.subject)}</strong><br><span style="font-size:12.5px;">${esc(m.message)}</span></td>
            <td>
              <select class="field__select" data-f="status">
                <option value="new"${m.status === 'new' ? ' selected' : ''}>New</option>
                <option value="in_progress"${m.status === 'in_progress' ? ' selected' : ''}>In Progress</option>
                <option value="resolved"${m.status === 'resolved' ? ' selected' : ''}>Resolved</option>
              </select>
            </td>
            <td><input type="text" class="field__input" data-f="notes" value="${esc(m.internal_notes || '')}" placeholder="Internal notes..."></td>
            <td style="text-align:right;"><button type="button" class="btn btn--secondary btn--sm" data-save-msg="${esc(m.id)}">Update</button></td>
          </tr>`).join('')}</tbody>
      </table></div>`;

      mount.querySelectorAll('[data-save-msg]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.saveMsg;
          const row = mount.querySelector(`[data-msg-row="${id}"]`);
          await API.put('/api/admin/contact-messages/' + encodeURIComponent(id), {
            status: row.querySelector('[data-f="status"]').value,
            internal_notes: row.querySelector('[data-f="notes"]').value.trim()
          });
          UI.toast('Message updated');
        });
      });
    } catch (err) {
      mount.innerHTML = `<div class="alert alert--info">Contact messages require Order Manager permission (${esc(err.message)}).</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('pages', 'Pages & Contact Messages');
    document.getElementById('msg-status').addEventListener('change', loadMessages);
    loadPages();
    loadMessages();
  });
})(window);
