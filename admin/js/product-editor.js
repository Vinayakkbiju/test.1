/**
 * KEY WEAR Admin — Product, Variant & R2 Image Editor
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  let productId = new URLSearchParams(global.location.search).get('id') || '';
  let currentVariants = [];

  async function loadCategories(selectedId) {
    const res = await API.get('/api/admin/categories');
    const sel = document.getElementById('p-category');
    sel.innerHTML = '<option value="">Uncategorised</option>' +
      res.items.map((c) => `<option value="${esc(c.id)}"${c.id === selectedId ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  }

  function renderVariants(variants) {
    currentVariants = variants;
    const mount = document.getElementById('variants-mount');
    const imgVarSel = document.getElementById('img-variant');
    imgVarSel.innerHTML = '<option value="">All Variants (Shared)</option>' +
      variants.map((v) => `<option value="${esc(v.id)}">${esc(v.colour_name)} (${esc(v.sku)})</option>`).join('');

    if (!variants.length) {
      mount.innerHTML = '<div class="empty-state">No colour variants yet. Add Orange, Burgundy, Black, White, Blue, Green, Pink, or Purple.</div>';
      return;
    }

    mount.innerHTML = `
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Colour</th><th>SKU</th><th>Stock</th><th>Low Threshold</th><th>Status</th><th style="text-align:right;">Save</th></tr></thead>
        <tbody>
          ${variants.map((v) => `
            <tr data-var-row="${esc(v.id)}">
              <td><span class="swatch-dot" style="background:${esc(v.colour_hex)};"></span> <strong>${esc(v.colour_name)}</strong></td>
              <td><input type="text" class="field__input" data-field="sku" value="${esc(v.sku)}" style="width:130px;"></td>
              <td><input type="number" class="field__input" data-field="stock_quantity" value="${v.stock_quantity}" min="0" style="width:90px;"></td>
              <td><input type="number" class="field__input" data-field="low_stock_threshold" value="${v.low_stock_threshold}" min="0" style="width:80px;"></td>
              <td>
                <select class="field__select" data-field="status">
                  <option value="active"${v.status === 'active' ? ' selected' : ''}>Active</option>
                  <option value="out_of_stock"${v.status === 'out_of_stock' ? ' selected' : ''}>Out of Stock</option>
                  <option value="coming_soon"${v.status === 'coming_soon' ? ' selected' : ''}>Coming Soon</option>
                  <option value="disabled"${v.status === 'disabled' ? ' selected' : ''}>Disabled</option>
                </select>
              </td>
              <td style="text-align:right;white-space:nowrap;">
                <button type="button" class="btn btn--secondary btn--sm" data-save-var="${esc(v.id)}">Update</button>
                <button type="button" class="btn btn--danger btn--sm" data-del-var="${esc(v.id)}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>`;

    mount.querySelectorAll('[data-save-var]').forEach((btn) => {
      btn.addEventListener('click', async function () {
        const id = btn.dataset.saveVar;
        const row = mount.querySelector(`[data-var-row="${id}"]`);
        try {
          await API.put('/api/admin/variants/' + encodeURIComponent(id), {
            sku: row.querySelector('[data-field="sku"]').value.trim(),
            stock_quantity: parseInt(row.querySelector('[data-field="stock_quantity"]').value, 10) || 0,
            low_stock_threshold: parseInt(row.querySelector('[data-field="low_stock_threshold"]').value, 10) || 5,
            status: row.querySelector('[data-field="status"]').value,
            stock_reason: 'Updated in Product Editor'
          });
          UI.toast('Variant updated');
          loadProduct();
        } catch (err) {
          UI.toast(err.message, true);
        }
      });
    });

    mount.querySelectorAll('[data-del-var]').forEach((btn) => {
      btn.addEventListener('click', async function () {
        if (!global.confirm('Delete this variant?')) return;
        try {
          await API.del('/api/admin/variants/' + encodeURIComponent(btn.dataset.delVar));
          UI.toast('Variant deleted');
          loadProduct();
        } catch (err) {
          UI.toast(err.message, true);
        }
      });
    });
  }

  function renderImages(images) {
    const mount = document.getElementById('images-mount');
    if (!images.length) {
      mount.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No images uploaded yet.</div>';
      return;
    }
    mount.innerHTML = images.map((img) => {
      const src = img.image_url.startsWith('/') || img.image_url.startsWith('http') ? img.image_url : '/' + img.image_url;
      return `
        <div class="card" style="margin-bottom:0;">
          <img src="${esc(src)}" alt="${esc(img.alt_text)}" style="width:100%;height:160px;object-fit:cover;">
          <div class="card__body" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;color:var(--text-muted);">${esc(img.alt_text || 'Product image')}</span>
            <button type="button" class="btn btn--danger btn--sm" data-del-img="${esc(img.id)}">Remove</button>
          </div>
        </div>`;
    }).join('');

    mount.querySelectorAll('[data-del-img]').forEach((btn) => {
      btn.addEventListener('click', async function () {
        try {
          await API.del('/api/admin/product-images/' + encodeURIComponent(btn.dataset.delImg));
          UI.toast('Image removed');
          loadProduct();
        } catch (err) {
          UI.toast(err.message, true);
        }
      });
    });
  }

  function renderMovements(movements) {
    const mount = document.getElementById('movements-mount');
    if (!movements.length) {
      mount.innerHTML = '<div class="empty-state">No stock movements recorded yet.</div>';
      return;
    }
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>SKU</th><th>Colour</th><th>Change</th><th>New Qty</th><th>Reason</th><th>Date</th></tr></thead>
      <tbody>${movements.map((m) => `<tr>
        <td><code>${esc(m.sku)}</code></td>
        <td>${esc(m.colour_name)}</td>
        <td><strong>${m.delta > 0 ? '+' + m.delta : m.delta}</strong></td>
        <td>${m.new_qty}</td>
        <td>${esc(m.reason)}</td>
        <td>${UI.formatDate(m.created_at)}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  async function loadProduct() {
    if (!productId) {
      await loadCategories('');
      return;
    }
    const res = await API.get('/api/admin/products/' + encodeURIComponent(productId));
    const p = res.product;
    document.getElementById('p-name').value = p.name;
    document.getElementById('p-slug').value = p.slug;
    document.getElementById('p-price').value = p.price;
    document.getElementById('p-sale-price').value = p.sale_price !== null ? p.sale_price : '';
    document.getElementById('p-status').value = p.status;
    document.getElementById('p-tier').value = p.tier_label || '';
    document.getElementById('p-featured').checked = !!p.is_featured;
    document.getElementById('p-short').value = p.short_description || '';
    document.getElementById('p-desc').value = p.description || '';
    await loadCategories(p.category_id);

    document.getElementById('variants-section').hidden = false;
    document.getElementById('images-section').hidden = false;
    document.getElementById('movements-section').hidden = false;
    renderVariants(res.variants);
    renderImages(res.images);
    renderMovements(res.stockMovements);
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('products', productId ? 'Edit Product' : 'Add Product');
    await loadProduct();

    document.getElementById('product-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const payload = {
        name: document.getElementById('p-name').value.trim(),
        slug: document.getElementById('p-slug').value.trim(),
        price: parseInt(document.getElementById('p-price').value, 10),
        sale_price: document.getElementById('p-sale-price').value === '' ? null : parseInt(document.getElementById('p-sale-price').value, 10),
        status: document.getElementById('p-status').value,
        category_id: document.getElementById('p-category').value || null,
        tier_label: document.getElementById('p-tier').value.trim(),
        is_featured: document.getElementById('p-featured').checked,
        short_description: document.getElementById('p-short').value.trim(),
        description: document.getElementById('p-desc').value.trim()
      };

      try {
        if (productId) {
          await API.put('/api/admin/products/' + encodeURIComponent(productId), payload);
          UI.toast('Product saved');
        } else {
          const created = await API.post('/api/admin/products', payload);
          UI.toast('Product created');
          global.location.href = '/admin/product-editor.html?id=' + encodeURIComponent(created.id);
        }
      } catch (err) {
        UI.toast(err.message, true);
      }
    });

    document.getElementById('add-variant-btn').addEventListener('click', async function () {
      const colourName = global.prompt('Colour Name (e.g. Orange, Burgundy, Black):');
      if (!colourName) return;
      const colourHex = global.prompt('Hex Colour (e.g. #E95B2B):', '#212224');
      if (!colourHex) return;
      const sku = global.prompt('SKU (e.g. KW-01-NEW):');
      if (!sku) return;
      const qty = parseInt(global.prompt('Initial Stock Quantity:', '10') || '0', 10);
      try {
        await API.post('/api/admin/products/' + encodeURIComponent(productId) + '/variants', {
          colour_name: colourName,
          colour_hex: colourHex,
          sku: sku,
          stock_quantity: qty
        });
        UI.toast('Variant added');
        loadProduct();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });

    document.getElementById('upload-img-btn').addEventListener('click', async function () {
      const fileInput = document.getElementById('img-file');
      const file = fileInput.files && fileInput.files[0];
      if (!file) { UI.toast('Select an image file first', true); return; }
      try {
        const up = await API.uploadImage(file, 'products');
        await API.post('/api/admin/products/' + encodeURIComponent(productId) + '/images', {
          variant_id: document.getElementById('img-variant').value || null,
          image_url: up.asset.public_url,
          thumb_url: up.asset.public_url,
          alt_text: document.getElementById('img-alt').value.trim() || file.name
        });
        fileInput.value = '';
        UI.toast('Image uploaded to R2');
        loadProduct();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });
  });
})(window);
