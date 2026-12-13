/**
 * KEY WEAR — Dedicated Wishlist Page Controller
 * Shows saved products with thumbnail, name, price, selected colour,
 * Remove option, and Add to Cart action, synced via localStorage.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;

  function render() {
    const mount = document.getElementById('wishlist-mount');
    const countLabel = document.getElementById('wishlist-count-label');
    const topActions = document.getElementById('wishlist-top-actions');
    if (!mount) return;

    const items = KW.Store.getWishlist();
    if (countLabel) {
      countLabel.textContent =
        items.length + (items.length === 1 ? ' saved colour edition' : ' saved colour editions') + ' on this device.';
    }

    if (topActions) {
      topActions.innerHTML = items.length
        ? '<button type="button" class="btn btn--outline btn--sm" id="clear-wishlist-btn">Clear Wishlist</button>'
        : '';
    }

    if (!items.length) {
      mount.innerHTML = `
        <div class="cart-empty-page">
          <div class="cart-empty__icon">
            <span style="width:26px;height:26px;display:block;">${KW.UI.ICONS.heart}</span>
          </div>
          <h2 class="display-sub">Your wishlist is empty.</h2>
          <p class="muted" style="max-width:42ch;">Tap the heart icon on any KEY WEAR colour edition to save it here for later.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
            <a href="shop.html" class="btn btn--primary btn--lg">Explore All Colours</a>
            <a href="collections.html" class="btn btn--secondary btn--lg">Browse Collections</a>
          </div>
        </div>`;
      return;
    }

    mount.innerHTML = `
      <div class="shop-grid" style="padding-top:8px;">
        ${items
          .map(function (entry) {
            const p = entry.product;
            const v = entry.variant;
            const av = KW.availability(v);
            const url = KW.productUrl(p, v.slug);

            return `
              <article class="product-card" data-wish-card data-product-id="${p.id}" data-color="${v.slug}">
                <div class="product-card__media">
                  <a href="${url}" aria-label="View ${esc(p.name)} in ${esc(v.name)}">
                    <img src="${v.thumb}" alt="${esc(p.name)} in ${esc(v.name)}" class="product-card__img" width="640" height="640" loading="lazy">
                  </a>
                  <span class="badge ${av.badge} product-card__badge">${av.label}</span>
                  <button type="button" class="wishlist-btn is-wishlisted" data-wish-remove="${p.id}:${v.slug}" aria-label="Remove ${esc(v.name)} from wishlist" title="Remove">${KW.UI.ICONS.trash}</button>
                </div>
                <div class="product-card__body">
                  <div>
                    <h3 class="product-card__title"><a href="${url}">${esc(p.name)}</a></h3>
                    <p class="product-card__meta" style="display:flex;align-items:center;gap:6px;">
                      <span class="swatch swatch--sm" style="background-color:${v.hex};" aria-hidden="true"></span>
                      <span>${esc(v.name)} · ${esc(v.finishLabel)}</span>
                    </p>
                  </div>
                  <div class="product-card__footer">
                    <span class="product-card__price">${KW.formatPrice(v.price)}</span>
                    <div class="product-card__actions">
                      <button type="button" class="btn btn--primary btn--sm" data-wish-add="${p.id}:${v.slug}" ${av.purchasable ? '' : 'disabled'}>Add to Cart</button>
                      <button type="button" class="btn btn--outline btn--sm" data-wish-remove="${p.id}:${v.slug}">Remove</button>
                    </div>
                  </div>
                </div>
              </article>`;
          })
          .join('')}
      </div>`;
  }

  document.addEventListener('DOMContentLoaded', function () {
    render();
    KW.Store.subscribe(render);

    document.getElementById('wishlist-mount').addEventListener('click', function (e) {
      const rem = e.target.closest('[data-wish-remove]');
      const add = e.target.closest('[data-wish-add]');
      if (rem) {
        const parts = rem.getAttribute('data-wish-remove').split(':');
        const res = KW.Store.toggleWishlist(parts[0], parts[1]);
        KW.UI.showToast('Removed ' + res.variant.name + ' from wishlist');
        return;
      }
      if (add) {
        const parts = add.getAttribute('data-wish-add').split(':');
        const v = KW.Store.addItem(parts[0], parts[1], 1);
        if (v) {
          KW.UI.showToast('Added ' + v.name + ' to your bag');
          KW.UI.openCartDrawer();
        }
      }
    });

    const topActions = document.getElementById('wishlist-top-actions');
    if (topActions) {
      topActions.addEventListener('click', function (e) {
        if (e.target.closest('#clear-wishlist-btn')) {
          KW.Store.clearWishlist();
          KW.UI.showToast('Wishlist cleared');
        }
      });
    }
  });
})(window);
