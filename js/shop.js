/**
 * KEY WEAR — Shop Collection Controller
 * Multi-select colour filters, price/availability/type filters (shown when relevant),
 * keyword search (?q=), sorting (including Customer Rating when genuine reviews exist),
 * Clear All filters, no-results suggestions, and Recently Viewed products.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;

  const state = {
    colours: [],
    min: '',
    max: '',
    availability: 'all',
    type: 'all',
    query: '',
    sort: 'featured',
    view: null
  };

  function allVariants() {
    const out = [];
    KW.PRODUCTS.forEach(function (p) {
      p.variants.forEach(function (v) { out.push({ p: p, v: v }); });
    });
    return out;
  }

  function capabilities() {
    const entries = allVariants();
    const colours = {};
    const statuses = {};
    const types = {};
    let min = Infinity;
    let max = -Infinity;
    entries.forEach(function (e) {
      colours[e.v.slug] = e.v;
      statuses[e.v.availability] = true;
      types[e.p.type] = true;
      min = Math.min(min, e.v.price);
      max = Math.max(max, e.v.price);
    });
    return {
      colours: Object.keys(colours).map(function (k) { return colours[k]; }),
      statuses: Object.keys(statuses),
      types: Object.keys(types),
      priceVaries: min !== max,
      min: min,
      max: max
    };
  }

  const caps = capabilities();
  const multiProduct = KW.PRODUCTS.length > 1;
  state.view = multiProduct ? 'products' : 'colours';

  function variantMatches(p, v) {
    if (state.colours.length && state.colours.indexOf(v.slug) === -1) return false;
    if (state.availability !== 'all' && v.availability !== state.availability) return false;
    if (state.type !== 'all' && p.type !== state.type) return false;
    if (state.min !== '' && v.price < parseFloat(state.min)) return false;
    if (state.max !== '' && v.price > parseFloat(state.max)) return false;
    if (state.query) {
      const q = state.query.toLowerCase();
      const hay = (
        p.name + ' ' + p.type + ' ' + p.description + ' ' + (p.searchKeywords || '') + ' ' +
        v.name + ' ' + v.finishLabel + ' ' + v.description + ' ' + v.sku
      ).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function activeFilterCount() {
    let n = state.colours.length;
    if (state.availability !== 'all') n++;
    if (state.type !== 'all') n++;
    if (state.min !== '' || state.max !== '') n++;
    if (state.query) n++;
    return n;
  }

  function buildListings() {
    const list = [];
    if (state.view === 'colours') {
      allVariants().forEach(function (e) {
        if (variantMatches(e.p, e.v)) {
          const rev = KW.Store.getReviewSummary ? KW.Store.getReviewSummary(e.p.id) : { average: 0 };
          list.push({
            product: e.p,
            variant: e.v,
            rank: e.p.featuredRank * 100 + e.v.featuredRank,
            order: e.p.releaseOrder * 100 + e.v.releaseOrder,
            price: e.v.price,
            rating: rev.average || 0
          });
        }
      });
    } else {
      KW.PRODUCTS.forEach(function (p) {
        const matches = p.variants.filter(function (v) { return variantMatches(p, v); });
        if (matches.length) {
          matches.sort(function (a, b) { return a.featuredRank - b.featuredRank; });
          const rev = KW.Store.getReviewSummary ? KW.Store.getReviewSummary(p.id) : { average: 0 };
          list.push({
            product: p,
            variant: matches[0],
            rank: p.featuredRank * 100,
            order: p.releaseOrder * 100,
            price: Math.min.apply(null, matches.map(function (m) { return m.price; })),
            rating: rev.average || 0
          });
        }
      });
    }
    const sorters = {
      featured: function (a, b) { return a.rank - b.rank; },
      newest: function (a, b) { return b.order - a.order; },
      'price-asc': function (a, b) { return a.price - b.price || a.rank - b.rank; },
      'price-desc': function (a, b) { return b.price - a.price || a.rank - b.rank; },
      rating: function (a, b) { return b.rating - a.rating || a.rank - b.rank; }
    };
    return list.sort(sorters[state.sort] || sorters.featured);
  }

  function renderSuggestions() {
    const mount = document.getElementById('shop-search-suggestions');
    if (!mount || !Array.isArray(KW.POPULAR_SEARCHES)) return;
    mount.innerHTML = KW.POPULAR_SEARCHES.slice(0, 5)
      .map(function (term) {
        return `<button type="button" class="search-chip" data-shop-chip="${esc(term)}">${esc(term)}</button>`;
      })
      .join('');
  }

  function renderFilterPanel() {
    const panel = document.getElementById('filter-panel');
    const toggle = document.getElementById('filter-toggle');
    let html = '';

    if (caps.colours.length > 1) {
      html += `<div class="filter-group"><span class="filter-group__label" id="lbl-colour">Filter by Colour (Multi-Select)</span>
        <div class="filter-pills" role="group" aria-labelledby="lbl-colour">
          <button type="button" class="filter-pill" data-colour="all" aria-pressed="${state.colours.length === 0}">All (${caps.colours.length})</button>
          ${caps.colours.map(function (c) {
            const on = state.colours.indexOf(c.slug) > -1;
            return `<button type="button" class="filter-pill" data-colour="${c.slug}" aria-pressed="${on}"><span class="swatch swatch--sm" style="background-color:${c.hex};" aria-hidden="true"></span>${esc(c.name)}</button>`;
          }).join('')}
        </div></div>`;
    }
    if (caps.types.length > 1) {
      html += `<div class="filter-group"><span class="filter-group__label" id="lbl-type">Product Type</span>
        <div class="filter-pills" role="group" aria-labelledby="lbl-type">
          <button type="button" class="filter-pill" data-type="all" aria-pressed="${state.type === 'all'}">All</button>
          ${caps.types.map(function (t) {
            return `<button type="button" class="filter-pill" data-type="${esc(t)}" aria-pressed="${state.type === t}">${esc(t)}</button>`;
          }).join('')}
        </div></div>`;
    }
    if (caps.priceVaries) {
      html += `<div class="filter-group"><span class="filter-group__label" id="lbl-price">Price</span>
        <div class="price-inputs" role="group" aria-labelledby="lbl-price">
          <label class="sr-only" for="price-min">Minimum price</label><input type="number" id="price-min" min="0" step="1" placeholder="Min" value="${esc(state.min)}">
          <span aria-hidden="true">–</span>
          <label class="sr-only" for="price-max">Maximum price</label><input type="number" id="price-max" min="0" step="1" placeholder="Max" value="${esc(state.max)}">
        </div></div>`;
    }
    if (caps.statuses.length > 1) {
      html += `<div class="filter-group"><span class="filter-group__label" id="lbl-avail">Availability</span>
        <div class="filter-pills" role="group" aria-labelledby="lbl-avail">
          <button type="button" class="filter-pill" data-avail="all" aria-pressed="${state.availability === 'all'}">All</button>
          ${caps.statuses.map(function (s) {
            return `<button type="button" class="filter-pill" data-avail="${s}" aria-pressed="${state.availability === s}">${esc((KW.AVAILABILITY[s] || { label: s }).label)}</button>`;
          }).join('')}
        </div></div>`;
    }
    const hasFilters = html !== '';
    if (hasFilters) {
      html += `<div class="filter-group"><button type="button" class="btn btn--outline btn--sm" id="clear-filters" ${activeFilterCount() ? '' : 'disabled'}>Clear All</button></div>`;
    }
    panel.innerHTML = html;
    panel.classList.toggle('has-filters', hasFilters);
    if (toggle) toggle.hidden = !hasFilters;
    const badge = document.getElementById('filter-count');
    if (badge) {
      const n = activeFilterCount();
      badge.textContent = String(n);
      badge.classList.toggle('is-on', n > 0);
    }
  }

  function renderGrid() {
    const grid = document.getElementById('shop-grid');
    const count = document.getElementById('shop-count');
    try {
      const list = buildListings();
      grid.setAttribute('aria-busy', 'false');
      count.textContent =
        'Showing ' +
        list.length +
        (state.view === 'colours' && !multiProduct
          ? (list.length === 1 ? ' colour edition' : ' colour editions')
          : (list.length === 1 ? ' product' : ' products')) +
        (state.query ? ' for “' + state.query + '”' : '');

      if (!list.length) {
        const popular = (KW.POPULAR_SEARCHES || []).slice(0, 4);
        grid.innerHTML = `<div class="empty-state">
          <h2>No matching editions found</h2>
          <p class="muted" style="margin-bottom:16px;">Clear your active filters or try one of these popular searches:</p>
          <div class="search-chips" style="justify-content:center;margin-bottom:18px;">
            ${popular.map(function (p) { return `<button type="button" class="search-chip" data-empty-chip="${esc(p)}">${esc(p)}</button>`; }).join('')}
          </div>
          <button type="button" class="btn btn--primary" id="empty-clear">Clear All Filters</button>
        </div>`;
        return;
      }
      grid.innerHTML = list.map(function (l) {
        return KW.UI.productCard(l.product, { colorSlug: l.variant.slug, swatches: true });
      }).join('');
    } catch (err) {
      grid.setAttribute('aria-busy', 'false');
      grid.innerHTML = `<div class="empty-state"><h2>Unable to load collection</h2><p class="muted" style="margin-bottom:18px;">Please try refreshing.</p><button type="button" class="btn btn--primary" id="retry-load">Retry</button></div>`;
      if (global.console) console.error(err);
    }
  }

  function renderRecentlyViewed() {
    const sec = document.getElementById('recently-viewed-section');
    const grid = document.getElementById('recently-viewed-grid');
    if (!sec || !grid || !KW.Store.getRecentViews) return;
    const items = KW.Store.getRecentViews(4);
    if (!items.length) {
      sec.hidden = true;
      return;
    }
    sec.hidden = false;
    grid.innerHTML = items
      .map(function (entry) {
        return KW.UI.productCard(entry.product, { colorSlug: entry.variant.slug, swatches: false });
      })
      .join('');
    KW.UI.bindProductCards(grid);
  }

  function syncRatingSortOption() {
    const sort = document.getElementById('sort-select');
    if (!sort) return;
    const totalReviews = KW.PRODUCTS.reduce(function (sum, p) {
      return sum + (KW.Store.getReviewSummary ? KW.Store.getReviewSummary(p.id).count : 0);
    }, 0);
    const existing = sort.querySelector('option[value="rating"]');
    if (totalReviews > 0 && !existing) {
      const opt = document.createElement('option');
      opt.value = 'rating';
      opt.textContent = 'Customer Rating';
      sort.appendChild(opt);
    } else if (totalReviews === 0 && existing) {
      existing.remove();
    }
  }

  function clearFilters() {
    state.colours = [];
    state.min = '';
    state.max = '';
    state.availability = 'all';
    state.type = 'all';
    state.query = '';
    const searchInput = document.getElementById('shop-search-input');
    if (searchInput) searchInput.value = '';
    renderFilterPanel();
    renderGrid();
  }

  document.addEventListener('DOMContentLoaded', function () {
    const grid = document.getElementById('shop-grid');
    const panel = document.getElementById('filter-panel');
    const toggle = document.getElementById('filter-toggle');
    const sort = document.getElementById('sort-select');
    const viewWrap = document.getElementById('view-toggle-wrap');
    const view = document.getElementById('view-select');
    const searchInput = document.getElementById('shop-search-input');
    const suggestions = document.getElementById('shop-search-suggestions');

    const sp = new URLSearchParams(global.location.search);
    const urlColour = sp.get('color');
    if (urlColour && caps.colours.some(function (c) { return c.slug === urlColour; })) {
      state.colours = [urlColour];
    }
    const urlQuery = sp.get('q');
    if (urlQuery) {
      state.query = urlQuery.trim();
      if (searchInput) searchInput.value = state.query;
      if (KW.Store.addRecentSearch) KW.Store.addRecentSearch(state.query);
    }
    const urlSort = sp.get('sort');
    if (urlSort && sort.querySelector('option[value="' + urlSort + '"]')) {
      state.sort = urlSort;
      sort.value = urlSort;
    }

    if (multiProduct && viewWrap) {
      viewWrap.hidden = false;
      view.value = state.view;
      view.addEventListener('change', function () {
        state.view = view.value;
        renderGrid();
      });
    }

    syncRatingSortOption();
    renderSuggestions();

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.query = searchInput.value.trim();
        renderFilterPanel();
        renderGrid();
      });
    }

    if (suggestions) {
      suggestions.addEventListener('click', function (e) {
        const chip = e.target.closest('[data-shop-chip]');
        if (!chip) return;
        state.query = chip.getAttribute('data-shop-chip');
        if (searchInput) searchInput.value = state.query;
        if (KW.Store.addRecentSearch) KW.Store.addRecentSearch(state.query);
        renderFilterPanel();
        renderGrid();
      });
    }

    sort.addEventListener('change', function () {
      state.sort = sort.value;
      renderGrid();
    });

    if (toggle) {
      toggle.addEventListener('click', function () {
        const open = panel.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }

    panel.addEventListener('click', function (e) {
      const c = e.target.closest('[data-colour]');
      const a = e.target.closest('[data-avail]');
      const t = e.target.closest('[data-type]');
      if (c) {
        const slug = c.getAttribute('data-colour');
        if (slug === 'all') {
          state.colours = [];
        } else {
          const idx = state.colours.indexOf(slug);
          if (idx > -1) state.colours.splice(idx, 1);
          else state.colours.push(slug);
        }
      } else if (a) {
        state.availability = a.getAttribute('data-avail');
      } else if (t) {
        state.type = t.getAttribute('data-type');
      } else if (e.target.closest('#clear-filters')) {
        clearFilters();
        return;
      } else {
        return;
      }
      renderFilterPanel();
      renderGrid();
    });

    panel.addEventListener('change', function (e) {
      if (e.target.id === 'price-min') state.min = e.target.value;
      if (e.target.id === 'price-max') state.max = e.target.value;
      if (e.target.id === 'price-min' || e.target.id === 'price-max') {
        renderFilterPanel();
        renderGrid();
      }
    });

    grid.addEventListener('click', function (e) {
      if (e.target.closest('#empty-clear')) {
        clearFilters();
        return;
      }
      const chip = e.target.closest('[data-empty-chip]');
      if (chip) {
        clearFilters();
        state.query = chip.getAttribute('data-empty-chip');
        if (searchInput) searchInput.value = state.query;
        renderFilterPanel();
        renderGrid();
        return;
      }
      if (e.target.closest('#retry-load')) renderGrid();
    });

    KW.UI.bindProductCards(grid);
    renderFilterPanel();
    renderGrid();
    renderRecentlyViewed();

    global.addEventListener('keywear:catalog-hydrated', function () {
      renderFilterPanel();
      renderGrid();
      renderRecentlyViewed();
    });
  });
})(window);
