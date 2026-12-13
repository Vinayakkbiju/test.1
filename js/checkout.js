/**
 * KEY WEAR — Distraction-Free Guest Checkout Controller
 * Collects and validates Contact Details, Shipping Address, Delivery Method,
 * Payment Method status, and Order Summary with preserved colour variants.
 * Strictly never simulates a successful payment when no gateway is configured.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;
  let shippingId = KW.CONFIG.shippingMethods[0].id;
  let appliedCouponCode = '';
  let appliedDiscount = 0;

  const shipping = function () {
    return KW.CONFIG.shippingMethods.find(function (m) { return m.id === shippingId; }) || KW.CONFIG.shippingMethods[0];
  };

  function field(id, label, opts) {
    opts = opts || {};
    return `<div class="field"><label class="field__label" for="${id}">${label}${opts.req ? ' *' : ''}</label>
      <input type="${opts.type || 'text'}" id="${id}" class="field__input" ${opts.ac ? 'autocomplete="' + opts.ac + '"' : ''} ${opts.ph ? 'placeholder="' + opts.ph + '"' : ''} ${opts.req ? 'required' : ''}>
      <span class="field__error" id="err-${id}"></span></div>`;
  }

  function render() {
    const mount = document.getElementById('checkout-mount');
    const items = KW.Store.getCart();

    if (!items.length) {
      mount.innerHTML = `
        <div class="cart-empty-page">
          <div class="cart-empty__icon">
            <span style="width:26px;height:26px;display:block;">${KW.UI.ICONS.flower}</span>
          </div>
          <h2 class="display-sub">Your bag is currently empty.</h2>
          <p class="muted" style="max-width:40ch;">Select your preferred KEY WEAR colour edition before proceeding to checkout.</p>
          <a href="shop.html" class="btn btn--primary btn--lg">Explore the Collection</a>
        </div>`;
      return;
    }

    const gw = KW.INTEGRATIONS.paymentGateway;
    const subtotal = KW.Store.getSubtotal();
    const ship = shipping();
    const tax = subtotal * (KW.CONFIG.taxRatePlaceholder || 0);
    const total = subtotal + ship.price + tax;

    mount.innerHTML = `
      <form id="checkout-form" class="checkout-layout" novalidate>
        <div>
          <!-- Step 1: Contact Details -->
          <section class="checkout-panel" aria-labelledby="h-contact">
            <h2 class="checkout-panel__title" id="h-contact"><span class="checkout-step-num">1</span>Contact Details</h2>
            <div class="form-grid-2">
              ${field('co-email', 'Email Address', { type: 'email', ac: 'email', req: true, ph: 'you@example.com' })}
              ${field('co-phone', 'Phone Number (for delivery updates)', { type: 'tel', ac: 'tel', req: true, ph: '+91 98XXXXXXXX' })}
            </div>
          </section>

          <!-- Step 2: Shipping Address -->
          <section class="checkout-panel" aria-labelledby="h-ship">
            <h2 class="checkout-panel__title" id="h-ship"><span class="checkout-step-num">2</span>Shipping Address</h2>
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div class="form-grid-2">
                ${field('co-first', 'First Name', { ac: 'given-name', req: true })}
                ${field('co-last', 'Last Name', { ac: 'family-name', req: true })}
              </div>
              ${field('co-address', 'Street Address', { ac: 'address-line1', req: true })}
              ${field('co-apt', 'Apartment, suite, etc. (optional)', { ac: 'address-line2' })}
              <div class="form-grid-2">
                ${field('co-city', 'City', { ac: 'address-level2', req: true })}
                ${field('co-region', 'State / Province / Region', { ac: 'address-level1', req: true })}
              </div>
              <div class="form-grid-2">
                ${field('co-postal', 'PIN / Postal Code', { ac: 'postal-code', req: true, ph: '560001' })}
                <div class="field">
                  <label class="field__label" for="co-country">Country *</label>
                  <select id="co-country" class="field__select" autocomplete="country" required>
                    <option value="">Select country</option>
                    <option selected>India</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Canada</option>
                    <option>Germany</option>
                    <option>France</option>
                    <option>Australia</option>
                    <option>Japan</option>
                    <option>Singapore</option>
                    <option>Other</option>
                  </select>
                  <span class="field__error" id="err-co-country"></span>
                </div>
              </div>
            </div>
          </section>

          <!-- Step 3: Delivery Method -->
          <section class="checkout-panel" aria-labelledby="h-del">
            <h2 class="checkout-panel__title" id="h-del"><span class="checkout-step-num">3</span>Delivery Method</h2>
            <div style="display:flex;flex-direction:column;gap:10px;" id="delivery-group" role="radiogroup" aria-labelledby="h-del">
              ${KW.CONFIG.shippingMethods.map(function (m) {
                return `<label class="delivery-option">
                  <span style="display:flex;gap:12px;align-items:flex-start;">
                    <input type="radio" name="delivery" value="${m.id}" ${m.id === shippingId ? 'checked' : ''} style="margin-top:4px;">
                    <span>
                      <strong style="display:block;font-size:14px;color:var(--espresso);">${esc(m.label)}</strong>
                      <span class="muted" style="font-size:12px;">${esc(m.eta)}</span>
                    </span>
                  </span>
                  <strong style="font-size:13px;text-align:right;color:var(--espresso);">${esc(m.priceDisplay)}</strong>
                </label>`;
              }).join('')}
            </div>
          </section>

          <!-- Step 4: Payment Method -->
          <section class="checkout-panel" aria-labelledby="h-pay">
            <h2 class="checkout-panel__title" id="h-pay"><span class="checkout-step-num">4</span>Payment Method</h2>
            <div style="margin-bottom:14px;">
              <p class="muted" style="font-size:13px;margin-bottom:8px;">Supported checkout methods (activated once a payment provider is connected):</p>
              <div class="payment-pills">
                ${(KW.CONFIG.plannedPaymentMethods || ['UPI', 'Debit & Credit Cards', 'Net Banking', 'Cash on Delivery'])
                  .map(function (m) { return '<span class="payment-pill">' + esc(m) + '</span>'; })
                  .join('')}
              </div>
            </div>
            <div class="integration-banner">
              <div><span class="badge badge--notice">${gw.configured ? 'Live Payment Gateway Active' : 'Payment Gateway Not Configured'}</span></div>
              <p>${esc(gw.statusMessage)}</p>
              ${gw.configured ? '' : '<p style="font-size:12px;">For PCI security, raw card or UPI credentials are never collected on an unconfigured storefront. Connect a real payment session endpoint (such as Razorpay or Stripe Checkout) in <code>js/integrations.js</code> to enable live transactions.</p>'}
            </div>
          </section>
        </div>

        <!-- Order Summary & Final Total -->
        <aside class="summary-card" aria-label="Order summary">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2 class="display-sub" style="font-size:1.35rem;">Order Summary</h2>
            <a href="cart.html" class="text-link" style="font-size:12px;">Edit Bag</a>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;padding-bottom:16px;border-bottom:1px solid rgba(59,46,40,0.16);">
            ${items.map(function (i) {
              return `<div style="display:flex;align-items:center;gap:12px;">
                <img src="${i.variant.thumb}" alt="${esc(i.product.name)} in ${esc(i.variant.name)}" width="54" height="54" style="width:54px;height:54px;border-radius:10px;object-fit:cover;border:1px solid var(--border-strong);background:var(--bg-photo);">
                <div style="flex:1;min-width:0;">
                  <div style="font-size:13px;font-weight:700;color:var(--espresso);">${esc(i.product.name)}</div>
                  <div class="muted" style="font-size:12px;display:flex;align-items:center;gap:6px;margin-top:2px;flex-wrap:wrap;">
                    <span class="swatch swatch--sm" style="background-color:${i.variant.hex};"></span>
                    <span>${esc(i.variant.name)} × ${i.quantity}</span>
                    ${i.edition ? `<span style="color:var(--ocean-blue);font-weight:600;">· ${esc(i.edition.name)}</span>` : ''}
                  </div>
                </div>
                <strong style="font-size:13px;color:var(--espresso);">${KW.formatPrice(i.lineTotal)}</strong>
              </div>`;
            }).join('')}
          </div>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input type="text" id="co-coupon" class="field__input" placeholder="Promo / Coupon Code" value="${esc(appliedCouponCode)}" style="flex:1;">
            <button type="button" id="co-coupon-btn" class="btn btn--secondary btn--sm">Apply</button>
          </div>
          <div id="co-coupon-msg" style="font-size:12px;margin-bottom:8px;" hidden></div>
          <div class="summary-row"><span>Subtotal</span><strong style="color:var(--espresso);">${KW.formatPrice(subtotal)}</strong></div>
          <div class="summary-row" id="sum-discount-row"${appliedDiscount ? '' : ' hidden'}><span>Discount</span><strong id="sum-discount" style="color:var(--ocean-blue);">-${KW.formatPrice(appliedDiscount)}</strong></div>
          <div class="summary-row"><span>Delivery</span><span id="sum-ship">${ship.price ? KW.formatPrice(ship.price) : 'Complimentary'}</span></div>
          <div class="summary-row"><span>Taxes</span><span>${tax ? KW.formatPrice(tax) : 'Configured at launch'}</span></div>
          <div class="summary-row summary-row--total"><span>Final Total</span><span id="sum-total">${KW.formatPrice(Math.max(0, subtotal - appliedDiscount) + ship.price + tax)}</span></div>
          <button type="submit" class="btn btn--primary btn--lg btn--full">${gw.configured ? 'Continue to Secure Payment' : 'Verify Checkout Details'}</button>
          <p class="muted" style="font-size:12px;text-align:center;">${gw.configured ? 'Redirects to your encrypted payment provider.' : 'No payment is charged and no fake order confirmation is generated.'}</p>
        </aside>
      </form>`;

    document.getElementById('delivery-group').addEventListener('change', function (e) {
      if (e.target.name !== 'delivery') return;
      shippingId = e.target.value;
      const s = shipping();
      document.getElementById('sum-ship').textContent = s.price ? KW.formatPrice(s.price) : 'Complimentary';
      document.getElementById('sum-total').textContent = KW.formatPrice(Math.max(0, subtotal - appliedDiscount) + s.price + tax);
    });

    const couponBtn = document.getElementById('co-coupon-btn');
    if (couponBtn) {
      couponBtn.addEventListener('click', async function () {
        const code = document.getElementById('co-coupon').value.trim().toUpperCase();
        const msgEl = document.getElementById('co-coupon-msg');
        if (!code || !KW.API || window.location.protocol === 'file:') return;
        try {
          const res = await KW.API.validateCoupon(
            code,
            items.map(function (i) { return { productId: i.product.id, colorSlug: i.variant.slug, quantity: i.quantity }; }),
            document.getElementById('co-email').value.trim()
          );
          appliedCouponCode = res.code;
          appliedDiscount = res.discountAmount || 0;
          document.getElementById('sum-discount-row').hidden = false;
          document.getElementById('sum-discount').textContent = '-' + KW.formatPrice(appliedDiscount);
          document.getElementById('sum-total').textContent = KW.formatPrice(Math.max(0, subtotal - appliedDiscount) + shipping().price + tax);
          msgEl.hidden = false;
          msgEl.style.color = 'var(--ocean-blue)';
          msgEl.textContent = 'Coupon ' + res.code + ' applied (-' + KW.formatPrice(appliedDiscount) + ')';
        } catch (err) {
          appliedCouponCode = '';
          appliedDiscount = 0;
          document.getElementById('sum-discount-row').hidden = true;
          document.getElementById('sum-total').textContent = KW.formatPrice(subtotal + shipping().price + tax);
          msgEl.hidden = false;
          msgEl.style.color = 'var(--danger)';
          msgEl.textContent = err.message || 'Invalid coupon';
        }
      });
    }

    document.getElementById('checkout-form').addEventListener('submit', function (e) {
      e.preventDefault();
      submit(items, subtotal, tax);
    });
  }

  function check(id, ok, msg) {
    const el = document.getElementById(id);
    el.classList.toggle('is-invalid', !ok);
    el.setAttribute('aria-invalid', String(!ok));
    document.getElementById('err-' + id).textContent = ok ? '' : msg;
    return ok;
  }

  function submit(items, subtotal, tax) {
    const v = function (id) { return document.getElementById(id).value.trim(); };
    const results = [
      check('co-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('co-email')), 'Please enter a valid email address.'),
      check('co-phone', /^[0-9+\-\s()]{7,18}$/.test(v('co-phone')), 'Please enter a valid phone number.'),
      check('co-first', v('co-first').length > 0, 'First name is required.'),
      check('co-last', v('co-last').length > 0, 'Last name is required.'),
      check('co-address', v('co-address').length > 3, 'Street address is required.'),
      check('co-city', v('co-city').length > 0, 'City is required.'),
      check('co-region', v('co-region').length > 0, 'State or region is required.'),
      check('co-postal', v('co-country') === 'India' ? /^[1-9][0-9]{5}$/.test(v('co-postal')) : v('co-postal').length >= 3, v('co-country') === 'India' ? 'Enter a valid 6-digit Indian PIN code.' : 'Postal code is required.'),
      check('co-country', v('co-country') !== '', 'Please select a country.')
    ];
    if (results.indexOf(false) > -1) {
      const bad = document.querySelector('.is-invalid');
      if (bad) bad.focus();
      KW.UI.showToast('Please review the highlighted checkout fields');
      return;
    }

    const s = shipping();
    const apiPayload = {
      email: v('co-email'),
      phone: v('co-phone'),
      address: {
        firstName: v('co-first'),
        lastName: v('co-last'),
        line1: v('co-address'),
        line2: v('co-apt'),
        city: v('co-city'),
        region: v('co-region'),
        postalCode: v('co-postal'),
        country: v('co-country')
      },
      shippingMethod: s.id,
      couponCode: appliedCouponCode || null,
      items: items.map(function (i) {
        return {
          productId: i.product.id,
          colorSlug: i.variant.slug,
          editionId: i.edition ? i.edition.id : null,
          features: i.features || [],
          quantity: i.quantity
        };
      })
    };

    if (KW.API && window.location.protocol !== 'file:') {
      KW.API.createOrder(apiPayload).then(function (res) {
        KW.Store.clearCart();
        const mount = document.getElementById('checkout-mount');
        mount.innerHTML = `
          <div class="checkout-panel" style="max-width:740px;margin-inline:auto;">
            <span class="badge badge--stock" style="margin-bottom:14px;">Order Recorded · ${esc(res.orderReference)}</span>
            <h2 class="display-sub" style="margin-bottom:10px;">Your order has been created (${esc(res.orderReference)}).</h2>
            <p class="muted" style="margin-bottom:18px;">
              ${res.paymentConfigured
                ? 'Proceed to complete your payment.'
                : 'Payment gateway is not connected yet, so payment status remains pending and no card was charged. Track this order anytime using your reference.'}
            </p>
            <div class="integration-banner" style="margin-bottom:20px;">
              <span><strong style="color:var(--espresso);">Order Reference:</strong> ${esc(res.orderReference)}</span>
              <span><strong style="color:var(--espresso);">Server-Calculated Total:</strong> ${KW.formatPrice(res.totalAmount)}</span>
              <span><strong style="color:var(--espresso);">Payment Status:</strong> ${esc(res.paymentStatus)}</span>
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;">
              <a href="order-tracking.html" class="btn btn--primary">Track Order</a>
              <a href="shop.html" class="btn btn--secondary">Continue Shopping</a>
            </div>
          </div>`;
        global.scrollTo({ top: 0, behavior: 'smooth' });
      }).catch(function (err) {
        KW.UI.showToast(err.message || 'Could not create order. Please try again.');
      });
      return;
    }

    const draft = {
      customer: { email: v('co-email'), phone: v('co-phone'), firstName: v('co-first'), lastName: v('co-last') },
      shippingAddress: { line1: v('co-address'), line2: v('co-apt'), city: v('co-city'), region: v('co-region'), postal: v('co-postal'), country: v('co-country') },
      deliveryMethod: s.id,
      items: items.map(function (i) {
        return {
          productId: i.product.id,
          sku: i.variant.sku,
          colour: i.variant.name,
          edition: i.edition ? i.edition.name : null,
          quantity: i.quantity,
          unitPrice: i.unitPrice
        };
      }),
      subtotal: subtotal,
      shipping: s.price,
      tax: tax,
      total: subtotal + s.price + tax
    };

    KW.INTEGRATIONS.checkout.submitOrder(draft).then(function (res) {
      if (res && res.redirectUrl) {
        global.location.href = res.redirectUrl;
        return;
      }
      const mount = document.getElementById('checkout-mount');
      mount.innerHTML = `
        <div class="checkout-panel" style="max-width:740px;margin-inline:auto;">
          <span class="badge badge--notice" style="margin-bottom:14px;">Payment Gateway Not Connected · No Payment Charged</span>
          <h2 class="display-sub" style="margin-bottom:10px;">Your shipping &amp; contact details are valid.</h2>
          <p class="muted" style="margin-bottom:18px;">${esc(res.message || 'No payment provider is configured yet, so no order has been placed.')}</p>
          <div class="integration-banner" style="margin-bottom:20px;">
            <span><strong style="color:var(--espresso);">Recipient:</strong> ${esc(draft.customer.firstName)} ${esc(draft.customer.lastName)} (${esc(draft.customer.email)})</span>
            <span><strong style="color:var(--espresso);">Destination:</strong> ${esc(draft.shippingAddress.line1)}, ${esc(draft.shippingAddress.city)}, ${esc(draft.shippingAddress.postal)}, ${esc(draft.shippingAddress.country)}</span>
            <span><strong style="color:var(--espresso);">Items:</strong> ${draft.items.map(function (it) { return esc(it.colour + (it.edition ? ' (' + it.edition + ')' : '') + ' × ' + it.quantity); }).join(', ')}</span>
            <span><strong style="color:var(--espresso);">Delivery &amp; Estimated Total:</strong> ${esc(s.label)} · ${KW.formatPrice(draft.total)}</span>
          </div>
          <p class="muted" style="font-size:13px;margin-bottom:20px;">Your shopping bag items and selected colours remain saved so nothing is lost.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <a href="cart.html" class="btn btn--primary">Return to Bag</a>
            <a href="shop.html" class="btn btn--secondary">Continue Exploring</a>
          </div>
        </div>`;
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function () {
      KW.UI.showToast('Checkout session could not be started. Please try again.');
    });
  }

  document.addEventListener('DOMContentLoaded', render);
})(window);
