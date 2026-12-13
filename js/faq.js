/**
 * KEY WEAR — FAQ page: categories, live search, deep links (?q= and #id)
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;
  let cat = 'all';
  let query = '';

  function matches(f) {
    if (cat !== 'all' && f.cat !== cat) return false;
    if (!query) return true;
    return (f.q + ' ' + f.a).toLowerCase().indexOf(query) > -1;
  }

  function renderCats() {
    const mount = document.getElementById('faq-cats');
    mount.innerHTML =
      '<button type="button" class="filter-pill" data-cat="all" aria-pressed="' + (cat === 'all') + '">All</button>' +
      KW.FAQ_CATEGORIES.map(function (c) {
        return '<button type="button" class="filter-pill" data-cat="' + c.id + '" aria-pressed="' + (cat === c.id) + '">' + esc(c.label) + '</button>';
      }).join('');
  }

  function render() {
    const mount = document.getElementById('faq-groups');
    const count = document.getElementById('faq-count');
    const shown = KW.FAQS.filter(matches);
    count.textContent = shown.length + (shown.length === 1 ? ' question' : ' questions');

    if (!shown.length) {
      mount.innerHTML = '<div class="empty-state" style="margin-top:40px;"><h2>No matching questions</h2><p class="muted" style="margin-bottom:16px;">Try a different search, or ask us directly.</p><a href="contact.html" class="btn btn--primary">Contact support</a></div>';
      return;
    }

    mount.innerHTML = '';
    KW.FAQ_CATEGORIES.forEach(function (c) {
      const items = shown.filter(function (f) { return f.cat === c.id; });
      if (!items.length) return;
      const section = document.createElement('section');
      section.className = 'faq-group';
      section.setAttribute('aria-labelledby', 'cat-' + c.id);
      section.innerHTML = '<h2 id="cat-' + c.id + '">' + esc(c.label) + '</h2><div></div>';
      mount.appendChild(section);
      KW.UI.renderAccordion(section.lastChild, items, { openFirst: false });
    });
    openFromHash();
  }

  function openFromHash() {
    const id = global.location.hash.replace('#', '');
    if (!id) return;
    const el = document.getElementById(id);
    if (el && el.classList.contains('accordion__item')) {
      el.classList.add('is-open');
      const t = el.querySelector('.accordion__trigger');
      if (t) t.setAttribute('aria-expanded', 'true');
      setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 60);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const input = document.getElementById('faq-search');
    const q = new URLSearchParams(global.location.search).get('q');
    if (q) {
      input.value = q;
      query = q.trim().toLowerCase();
    }
    const hash = global.location.hash.replace('#', '');
    const target = KW.FAQS.find(function (f) { return f.id === hash; });
    if (target && !query) cat = 'all';

    input.addEventListener('input', function () {
      query = input.value.trim().toLowerCase();
      render();
    });
    document.getElementById('faq-cats').addEventListener('click', function (e) {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      cat = b.getAttribute('data-cat');
      renderCats();
      render();
    });
    renderCats();
    render();
  });
})(window);
