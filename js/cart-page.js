/**
 * KEY WEAR — Dedicated Cart Page Controller
 * Displays product thumbnails, selected colours, unit prices, quantity controls,
 * remove options, subtotal, shipping estimate, total, and persistent empty state.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;

  function render() {
    const mount = document.getElementById('cart-page-mount');
    if (!mount) return;
    const items = KW.Store.getCart();

    if (!items.length) {
      mount.innerHTML = `
        <div class="cart-empty-page">
          <div class="cart-empty__icon">
            <span style="width:26px;height:26px;display:block;">${KW.UI.ICONS.flower}</span>
          </div>
          <h2 class="display-sub">Your shopping bag is empty.</h2>
          <p class="muted" style="max-width:42ch;">Explore our eight signature finishes — any edition you add stays saved here across page refreshes.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
            <a href="shop.html" class="btn btn--primary btn--lg">Explore the Collection</a>
            <a href="index.html" class="btn btn--secondary btn--lg">Return Home</a>
          </div>
        </div>`;
      return;
    }

    const subtotal = KW.Store.getSubtotal();
    const ship = KW.CONFIG.shippingMethods[0];
    const count = KW.Store.getItemCount();

    mount.innerHTML = `
      <div class="cart-layout">
        <div>
          <div class="cart-lines">
            ${items.map(function (i) {
              const url = KW.productUrl(i.product, i.colorSlug);
              return `
              <div class="cart-line">
                <a href="${url}">
                  <img class="cart-line__img" src="${i.variant.thumb}" alt="${esc(i.product.name)} in ${esc(i.variant.name)}" width="114" height="114">
                </a>
                <div>
                  <div class="cart-line__top">
                    <div>
                      <a href="${url}" style="font-family:var(--font-display);font-size:1.08rem;font-weight:700;">${esc(i.product.name)}</a>
                      <div class="cart-item__variant" style="font-size:13px;margin-top:6px;">
                        <span class="swatch swatch--sm" style="background-color:${i.variant.hex};"></span>
                        <span>Colour: <strong style="color:var(--espresso);">${esc(i.variant.name)}</strong> · ${esc(i.variant.finishLabel)}</span>
                      </div>
                      ${i.edition ? `<p style="font-size:12px;margin-top:4px;font-weight:600;color:var(--ocean-blue);">Custom Edition: ${esc(i.edition.name)}</p>` : ''}
                      <p class="muted" style="font-size:12px;margin-top:4px;">Unit price: ${KW.formatPrice(i.unitPrice)}</p>
                    </div>
                    <button type="button" class="btn btn--ghost btn--sm" data-remove="${i.key}" aria-label="Remove ${esc(i.variant.name)} from bag">Remove</button>
                  </div>
                  <div class="cart-line__bottom">
                    <div class="qty-control" role="group" aria-label="Quantity for ${esc(i.variant.name)}">
                      <button type="button" class="qty-control__btn" data-dec="${i.key}" aria-label="Decrease quantity">−</button>
                      <span class="qty-control__val" aria-live="polite">${i.quantity}</span>
                      <button type="button" class="qty-control__btn" data-inc="${i.key}" aria-label="Increase quantity">+</button>
                    </div>
                    <strong style="font-size:1.02rem;">${KW.formatPrice(i.lineTotal)}</strong>
                  </div>
                </div>
              </div>`;
            }).join('')}
          </div>
          <p style="margin-top:18px;"><a href="shop.html" class="text-link">← Continue exploring the collection</a></p>
        </div>

        <aside class="summary-card" aria-label="Order summary">
          <h2 class="display-sub" style="font-size:1.35rem;">Order Summary</h2>
          <div class="summary-row">
            <span>Subtotal (${count} ${count === 1 ? 'item' : 'items'})</span>
            <strong style="color:var(--espresso);">${KW.formatPrice(subtotal)}</strong>
          </div>
          <div class="summary-row">
            <span>Shipping Estimate</span>
            <span>${esc(ship.priceDisplay)}</span>
          </div>
          <div class="summary-row">
            <span>Taxes</span>
            <span>Calculated at checkout</span>
          </div>
          <div class="summary-row summary-row--total">
            <span>Total</span>
            <span>${KW.formatPrice(subtotal + ship.price)}</span>
          </div>
          <a href="checkout.html" class="btn btn--primary btn--lg btn--full">Proceed to Checkout</a>
          <a href="shop.html" class="btn btn--secondary btn--full">Continue Shopping</a>
          <p class="muted" style="font-size:12px;">Prices and shipping estimates are editable placeholders until launch rates are finalised.</p>
        </aside>
      </div>`;
  }

  document.addEventListener('DOMContentLoaded', function () {
    render();
    KW.Store.subscribe(render);
    document.getElementById('cart-page-mount').addEventListener('click', function (e) {
      const find = function (k) { return KW.Store.getCart().find(function (i) { return i.key === k; }); };
      const dec = e.target.closest('[data-dec]');
      const inc = e.target.closest('[data-inc]');
      const rem = e.target.closest('[data-remove]');
      if (dec) {
        const l = find(dec.getAttribute('data-dec'));
        if (l) KW.Store.updateQuantity(l.key, l.quantity - 1);
      } else if (inc) {
        const l = find(inc.getAttribute('data-inc'));
        if (l) KW.Store.updateQuantity(l.key, l.quantity + 1);
      } else if (rem) {
        KW.Store.removeItem(rem.getAttribute('data-remove'));
        KW.UI.showToast('Removed from your bag');
      }
    });
  });
})(window);
