/**
 * KEY WEAR — Order Tracking Controller
 * Validates Order ID + contact details and calls KW.INTEGRATIONS.orderTracking.
 * Strictly never fabricates tracking numbers or fake delivery timelines when
 * no fulfilment backend is connected.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;
  const $ = function (id) { return document.getElementById(id); };

  function check(id, ok, msg) {
    const input = $(id);
    input.classList.toggle('is-invalid', !ok);
    input.setAttribute('aria-invalid', String(!ok));
    $('err-' + id).textContent = ok ? '' : msg;
    return ok;
  }

  document.addEventListener('DOMContentLoaded', function () {
    const ot = KW.INTEGRATIONS.orderTracking;
    const note = $('tracking-integration-note');
    if (note) {
      note.textContent = ot.configured
        ? 'Live carrier tracking is connected.'
        : ot.statusMessage;
    }

    const form = $('tracking-form');
    const result = $('tracking-result');
    if (!form || !result) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const orderId = $('track-order-id').value.trim();
      const contact = $('track-contact').value.trim();

      const ok1 = check('track-order-id', orderId.length >= 4, 'Please enter a valid Order ID (at least 4 characters).');
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
      const isPhone = /^[0-9+\-\s()]{7,18}$/.test(contact);
      const ok2 = check('track-contact', isEmail || isPhone, 'Please enter a valid email address or phone number.');

      if (!ok1 || !ok2) {
        const bad = document.querySelector('.is-invalid');
        if (bad) bad.focus();
        return;
      }

      result.hidden = false;
      result.innerHTML = '<div class="form-status">Checking order status…</div>';

      ot.lookup(orderId, contact)
        .then(function (res) {
          if (res && res.found) {
            result.innerHTML = `<div class="form-status is-success">
              <strong>Order ${esc(res.orderId || orderId)}</strong><br>
              <span>Status: ${esc(res.stage || 'Confirmed')}</span>
              ${res.carrier ? '<br><span>Carrier: ' + esc(res.carrier) + '</span>' : ''}
            </div>`;
            return;
          }
          result.innerHTML = `<div class="integration-banner">
            <div><span class="badge badge--notice">${ot.configured ? 'Order Not Found' : 'Fulfilment Tracking Not Connected'}</span></div>
            <p>${esc(res && res.message ? res.message : ot.statusMessage)}</p>
            <p style="font-size:12px;">Submitted reference: <strong>${esc(orderId)}</strong> · <strong>${esc(contact)}</strong>. Connect your order API in <code>js/integrations.js</code> to show live shipment events.</p>
          </div>`;
        })
        .catch(function () {
          result.innerHTML = '<div class="form-status is-error">Unable to reach order tracking right now. Please try again shortly.</div>';
        });
    });
  });
})(window);
