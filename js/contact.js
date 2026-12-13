/**
 * KEY WEAR — Contact page
 * Never claims a message was sent unless a backend endpoint is configured.
 * Fallback: if a support email is set in KW.CONFIG.contact, open a prefilled email.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;
  const $ = function (id) { return document.getElementById(id); };

  function setStatus(msg, cls) {
    const s = $('contact-status');
    s.hidden = false;
    s.className = 'form-status ' + (cls || '');
    s.innerHTML = msg;
  }

  function check(id, errId, ok, message) {
    const input = $(id);
    input.classList.toggle('is-invalid', !ok);
    input.setAttribute('aria-invalid', String(!ok));
    $(errId).textContent = ok ? '' : message;
    return ok;
  }

  document.addEventListener('DOMContentLoaded', function () {
    const c = KW.CONFIG.contact;
    $('info-email').innerHTML = c.email
      ? '<a href="mailto:' + esc(c.email) + '" style="text-decoration:underline;">' + esc(c.email) + '</a>'
      : '<span class="placeholder-badge">To be added</span> A support email address will appear here.';
    $('info-phone').innerHTML = c.phone || c.hours
      ? esc(c.phone) + (c.hours ? '<br>' + esc(c.hours) : '')
      : '<span class="placeholder-badge">To be added</span> Phone support and opening hours are not set up yet.';

    $('contact-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const results = [
        check('c-name', 'err-c-name', $('c-name').value.trim().length > 1, 'Please enter your name.'),
        check('c-email', 'err-c-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('c-email').value.trim()), 'Please enter a valid email address.'),
        check('c-msg', 'err-c-msg', $('c-msg').value.trim().length >= 10, 'Please write at least a short sentence.')
      ];
      if (results.indexOf(false) > -1) {
        const bad = document.querySelector('.is-invalid');
        if (bad) bad.focus();
        return;
      }

      const payload = {
        name: $('c-name').value.trim(),
        email: $('c-email').value.trim(),
        topic: $('c-topic').value,
        order: $('c-order').value.trim(),
        message: $('c-msg').value.trim()
      };

      KW.INTEGRATIONS.supportForm.submit(payload).then(function (res) {
        if (res.ok && res.live) {
          $('contact-form').reset();
          setStatus(esc(res.message), 'is-success');
          return;
        }
        if (c.email) {
          const body = payload.message + '\n\n— ' + payload.name + (payload.order ? '\nOrder: ' + payload.order : '');
          global.location.href = 'mailto:' + c.email + '?subject=' + encodeURIComponent('[' + payload.topic + '] KEY WEAR support') + '&body=' + encodeURIComponent(body);
          setStatus('Your email app should open with your message ready to send. Nothing has been sent yet.', '');
          return;
        }
        setStatus('<strong>Your message has not been sent.</strong> The contact form isn’t connected to an inbox yet and no support email has been set. Please check back soon.', 'is-error');
      }).catch(function () {
        setStatus('<strong>Your message could not be sent.</strong> Please try again in a moment.', 'is-error');
      });
    });
  });
})(window);
