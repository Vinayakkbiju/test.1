/**
 * KEY WEAR Admin — Products Listing Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadProducts() {
    const mount = document.getElementById('products-table-mount');
    const q = document.getElementById('prod-search').value.trim();
    const status = document.getElementById('prod-status').value;
    const sort = document.getElementById('prod-sort').value;
    const params = new URLSearchParams({ sort });
    if (q) params.set('q', q);
    if (status) params.set('status', status);

    try {
      const res = await API.get('/api/admin/products?' + params.toString());
      if (!res.items.length) {
        mount.innerHTML = '<div class="empty-state">No products match your filter. <a href="/admin/product-editor.html" style="text-decoration:underline;">Create a product</a></div>';
        return;
      }

      mount.innerHTML = `
        <div class="table-wrap"><table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Variants / Stock</th>
              <th>Status</th>
              <th>Featured</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${res.items.map((p) => {
              const badge = p.status === 'active' ? 'success' : p.status === 'draft' ? 'warning' : 'neutral';
              return `<tr>
                <td>
                  <strong>${esc(p.name)}</strong><br>
                  <span style="font-size:12px;color:var(--text-muted);">/${esc(p.slug)}</span>
                </td>
                <td>${esc(p.category_name || '—')}</td>
                <td>
                  ${UI.formatMoney(p.price)}
                  ${p.sale_price !== null && p.sale_price !== undefined ? `<br><span style="font-size:12px;color:var(--success);">Sale: ${UI.formatMoney(p.sale_price)}</span>` : ''}
                </td>
                <td>${p.variant_count} variants · <strong>${p.total_stock}</strong> units</td>
                <td><span class="badge badge--${badge}">${esc(p.status)}</span></td>
                <td>${p.is_featured ? '<span class="badge badge--neutral">Featured</span>' : '—'}</td>
                <td style="text-align:right;white-space:nowrap;">
                  <a href="/admin/product-editor.html?id=${encodeURIComponent(p.id)}" class="btn btn--secondary btn--sm">Edit</a>
                  <button type="button" class="btn btn--secondary btn--sm" data-dup="${esc(p.id)}">Duplicate</button>
                  <button type="button" class="btn btn--danger btn--sm" data-del="${esc(p.id)}" data-name="${esc(p.name)}">Delete</button>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>`;

      mount.querySelectorAll('[data-dup]').forEach((btn) => {
        btn.addEventListener('click', async function () {
          try {
            await API.post('/api/admin/products/' + encodeURIComponent(btn.dataset.dup) + '/duplicate', {});
            UI.toast('Product duplicated as draft');
            loadProducts();
          } catch (err) {
            UI.toast(err.message, true);
          }
        });
      });

      mount.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', async function () {
          if (!global.confirm(`Delete "${btn.dataset.name}"? Products linked to orders cannot be deleted.`)) return;
          try {
            await API.del('/api/admin/products/' + encodeURIComponent(btn.dataset.del));
            UI.toast('Product deleted');
            loadProducts();
          } catch (err) {
            UI.toast(err.message, true);
          }
        });
      });
    } catch (err) {
      mount.innerHTML = `<div class="alert alert--error">${esc(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('products', 'Products & Inventory');
    document.getElementById('prod-filter-btn').addEventListener('click', loadProducts);
    document.getElementById('prod-search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') loadProducts();
    });
    loadProducts();
  });
})(window);
