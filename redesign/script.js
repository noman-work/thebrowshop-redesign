/* The Brow Shop NZ – redesign prototype. Front-end demo only: no data leaves the browser. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var money = function (n) { return '$' + n.toFixed(2); };

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  /* ---------- cart (localStorage, demo) ---------- */
  var KEY = 'bbs-cart';
  function getCart() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function setCart(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} paintCart(); document.dispatchEvent(new CustomEvent('cart:change')); }
  function paintCart() {
    var c = getCart(), n = 0, t = 0;
    c.forEach(function (i) { n += i.qty; t += i.qty * i.price; });
    $$('[data-cart-count]').forEach(function (e) { e.textContent = n; });
    $$('.cart-price').forEach(function (e) { e.textContent = money(t); });
  }
  window.BBSCart = { get: getCart, set: setCart, money: money };
  paintCart();
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (b) {
      var c = getCart(), id = b.dataset.id, f = c.filter(function (i) { return i.id === id; })[0];
      var qty = parseInt(b.dataset.qty || '1', 10);
      if (f) f.qty += qty; else c.push({ id: id, name: b.dataset.name, price: parseFloat(b.dataset.price), img: b.dataset.img, qty: qty, variant: b.dataset.variant || '' });
      setCart(c); toast('Added to cart: ' + b.dataset.name);
    }
    var n = e.target.closest('[data-notify]');
    if (n) toast('Demo only: stock notifications are not connected.');
  });

  /* ---------- menu ---------- */
  var header = $('.site-header'), bar = $('#menu-bar'), toggle = $('.menu-toggle');
  var mqMobile = window.matchMedia('(max-width: 900px)');
  function closeMenus(except) {
    $$('.menu-item[aria-controls]', bar).forEach(function (b) {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      var p = document.getElementById(b.getAttribute('aria-controls')); if (p) p.hidden = true;
    });
  }
  if (bar) {
    $$('.menu-item[aria-controls]', bar).forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        closeMenus(b);
        b.setAttribute('aria-expanded', String(!open));
        document.getElementById(b.getAttribute('aria-controls')).hidden = open;
      });
    });
    bar.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var open = $('.menu-item[aria-expanded="true"]', bar);
        if (open) { closeMenus(); open.focus(); e.stopPropagation(); }
      }
    });
    bar.addEventListener('focusout', function (e) {
      if (mqMobile.matches) return;
      if (e.relatedTarget && !bar.contains(e.relatedTarget)) closeMenus();
    });
    document.addEventListener('click', function (e) {
      if (!mqMobile.matches && !e.target.closest('.menu-bar')) closeMenus();
    });
  }
  var closeBtn = $('.menu-close');
  function setMenu(open) {
    if (!bar) return;
    bar.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open && mqMobile.matches);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
    if (open) { if (closeBtn && mqMobile.matches) setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, 60); }
    else { closeMenus(); }
  }
  if (toggle) toggle.addEventListener('click', function () { setMenu(!bar.classList.contains('is-open')); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); if (toggle) toggle.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && bar && bar.classList.contains('is-open') && mqMobile.matches && !$('.menu-item[aria-expanded="true"]', bar)) { setMenu(false); if (toggle) toggle.focus(); }
  });
  mqMobile.addEventListener('change', function () { closeMenus(); setMenu(false); });

  /* ---------- search suggestions ---------- */
  function initSearch(input, box) {
    if (!input || !box || !window.BROWSHOP) return;
    var D = window.BROWSHOP, links = [];
    function build(q) {
      var t = q.toLowerCase().split(/\s+/).filter(Boolean);
      box.textContent = '';
      if (!t.length) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
      var hit = function (n) { n = n.toLowerCase(); return t.every(function (w) { return n.indexOf(w) > -1; }); };
      var prods = D.p.filter(function (p) { return hit(p.n); });
      var cats = Object.keys(D.c).filter(function (k) { return hit(D.c[k][0]); }).slice(0, 3);
      var brs = Object.keys(D.b).filter(function (k) { return hit(D.b[k]); }).slice(0, 3);
      if (!prods.length && !cats.length && !brs.length) {
        var p = document.createElement('p'); p.className = 's-empty'; p.textContent = 'No matches for “' + q + '”.';
        box.appendChild(p);
        var a = document.createElement('a'); a.className = 'btn'; a.href = 'shop.html'; a.textContent = 'Browse all products'; a.style.margin = '0 1rem 1rem'; a.style.display = 'inline-flex';
        box.appendChild(a);
      } else {
        brs.forEach(function (k) { box.appendChild(row('brand.html?b=' + k, null, D.b[k], 'Brand')); });
        cats.forEach(function (k) { box.appendChild(row('category.html?c=' + k, null, D.c[k][0], 'Category')); });
        prods.slice(0, 6).forEach(function (p) { box.appendChild(row('product.html', p.i && p.i[0], p.n, p.np ? p.np.split(' ').pop() : '')); });
        var f = document.createElement('div'); f.className = 'suggest-foot';
        var all = document.createElement('a'); all.className = 'btn btn-quiet'; all.href = 'search-results.html?q=' + encodeURIComponent(q);
        all.textContent = 'See all ' + prods.length + ' product results'; all.style.display = 'inline-flex';
        f.appendChild(all); box.appendChild(f);
      }
      box.hidden = false; input.setAttribute('aria-expanded', 'true');
      links = $$('a', box);
    }
    function row(href, img, name, meta) {
      var a = document.createElement('a'); a.href = href;
      var im = document.createElement(img ? 'img' : 'span');
      if (img) { im.src = '../images/' + img; im.alt = ''; im.width = 48; im.height = 48; im.loading = 'lazy'; }
      var n = document.createElement('span'); n.className = 's-name'; n.textContent = name;
      var m = document.createElement('span'); m.className = 's-price'; m.textContent = meta;
      a.appendChild(im); a.appendChild(n); a.appendChild(m); return a;
    }
    input.addEventListener('input', function () { build(input.value.trim()); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && links.length && !box.hidden) { e.preventDefault(); links[0].focus(); }
      if (e.key === 'Escape') { box.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    });
    box.addEventListener('keydown', function (e) {
      var i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (links[i + 1] || links[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) input.focus(); else links[i - 1].focus(); }
      if (e.key === 'Escape') { box.hidden = true; input.focus(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); } });
  }
  initSearch($('#q-head'), $('#suggest-head'));

  /* ---------- phone header: search icon opens the field inside the bar ---------- */
  (function () {
    var btn = $('.search-open'), hdr = $('.hdr'), form = $('#head-search'), input = $('#q-head');
    if (!btn || !form) return;
    function setSearch(open, refocus) {
      hdr.classList.toggle('search-on', open); btn.setAttribute('aria-expanded', String(open));
      if (open) input.focus();
      else { $('#suggest-head').hidden = true; input.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); }
    }
    btn.addEventListener('click', function () { setSearch(true); });
    $('.search-close', form).addEventListener('click', function () { setSearch(false, true); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); setSearch(false, true); } });
    document.addEventListener('click', function (e) { if (hdr.classList.contains('search-on') && !e.target.closest('.hdr')) setSearch(false); });
    window.matchMedia('(max-width: 900px)').addEventListener('change', function () { setSearch(false); });
  })();
  // prefill the header field on the search results page
  var qp = new URLSearchParams(location.search).get('q');
  if (qp && $('#q-head')) $('#q-head').value = qp;

  /* ---------- hero ---------- */
  // pull the full-bleed hero up under the floating header
  function setHdrH() { if (header && !(bar && bar.classList.contains('is-open'))) document.documentElement.style.setProperty('--hdr-h', header.offsetHeight + 'px'); }
  setHdrH(); window.addEventListener('resize', setHdrH); window.addEventListener('load', setHdrH);
  var stage = $('#hero-stage');
  if (stage) {
    var copies = $$('.hero-copy'), slides = $$('.slide', stage), dots = $$('.dots button'), idx = 0, timer = null, paused = reduce;
    var toggleBtn = $('[data-hero="toggle"]');
    function show(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === idx; s.classList.toggle('is-active', on);
        var c = copies[k];
        if (c) { c.classList.toggle('is-active', on); if (on) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true'); var a = $('a', c); if (a) { if (on) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1'); } }
        var im = $('img', s); if (im && im.loading === 'lazy') im.loading = 'eager';
      });
      dots.forEach(function (d, k) { if (k === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    function play() { clearInterval(timer); if (!paused) timer = setInterval(function () { show(idx + 1); }, 5000); }
    function setPaused(p) {
      paused = p; if (toggleBtn) { toggleBtn.setAttribute('aria-pressed', String(p)); toggleBtn.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow'); }
      play();
    }
    $('[data-hero="prev"]').addEventListener('click', function () { show(idx - 1); play(); });
    $('[data-hero="next"]').addEventListener('click', function () { show(idx + 1); play(); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k); play(); }); });
    if (toggleBtn) toggleBtn.addEventListener('click', function () { setPaused(!paused); });
    var hero = $('.hero');
    // keep sliding while the pointer is over the photo; hold only while reading the card or tabbing through by keyboard
    var card = $('.hero-card');
    card.addEventListener('mouseenter', function () { clearInterval(timer); });
    card.addEventListener('mouseleave', play);
    hero.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) clearInterval(timer); });
    hero.addEventListener('focusout', play);
    // phones have no arrows: swipe the photo or the text to change slide
    var sx = null, sy = null;
    hero.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { show(idx + (dx < 0 ? 1 : -1)); play(); }
    }, { passive: true });
    if (reduce && toggleBtn) toggleBtn.setAttribute('aria-pressed', 'true');
    play();
  }

  /* ---------- tabs + product rail ---------- */
  function railState() {
    var r = activeRail(); if (!r) return;
    var p = $('[data-rail="prev"]'), n = $('[data-rail="next"]'); if (!p) return;
    p.disabled = r.scrollLeft < 4; n.disabled = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4;
  }
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    function selectTab(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus(); railState();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectTab(t); });
      t.addEventListener('keydown', function (e) {
        var k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); selectTab(tabs[(i + k + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); selectTab(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); selectTab(tabs[tabs.length - 1], true); }
      });
    });
  });
  function activeRail() { return $('[role="tabpanel"]:not([hidden]) .rail') || $('.rail'); }
  $$('[data-rail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = activeRail(), step = r.clientWidth * .8;
      r.scrollBy({ left: b.dataset.rail === 'next' ? step : -step, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  $$('.rail').forEach(function (r) { r.addEventListener('scroll', railState, { passive: true }); });
  window.addEventListener('resize', railState); railState();

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var IMG = '../images/';

  /* ---------- product card (same markup as the static cards) ---------- */
  var BI = {};
  [['options', '<path d="M4 12h15M13 6l6 6-6 6"/>'],
   ['lock', '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'],
   ['bag', '<path d="M5.5 8.5h13l-1 11h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>'],
   ['bell', '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20.5h4"/>']].forEach(function (a) {
    BI[a[0]] = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + a[1] + '</svg>';
  });
  function cardHTML(p, lazy) {
    var imgs = p.i || [], ld = lazy === false ? '' : ' loading="lazy"';
    var media = '<img src="' + IMG + esc(imgs[0]) + '" alt="' + esc(p.n) + '" width="400" height="400"' + ld + '>';
    if (imgs[1]) media += '<img src="' + IMG + esc(imgs[1]) + '" alt="" width="400" height="400" loading="lazy">';
    var badges = '';
    if (p.d) badges += '<span class="badge">-' + p.d + '%</span>';
    if (p.w) badges += '<span class="badge soft">New!</span>';
    if (p.o) badges += '<span class="badge mute">Out of stock</span>';
    if (badges) badges = '<div class="badges">' + badges + '</div>';
    var price = p.np ? '<span class="now">' + esc(p.np) + '</span>' + (p.wp ? ' <s class="was">' + esc(p.wp) + '</s>' : '') : '';
    var btn;
    if (p.bt === 'Select options') btn = '<a class="btn" href="product.html">' + BI.options + '<span>Select options</span><span class="sr-only"> for ' + esc(p.n) + '</span></a>';
    else if (p.bt === 'Add to cart') btn = '<button class="btn" type="button" data-add data-id="' + esc(p.s) + '" data-name="' + esc(p.n) + '" data-price="' + p.lo + '" data-img="' + esc(imgs[0]) + '">' + BI.bag + '<span>Add to cart</span><span class="sr-only"> ' + esc(p.n) + '</span></button>';
    else btn = '<button class="btn btn-quiet" type="button" data-notify>' + BI.bell + '<span>Get notified</span><span class="sr-only"> about ' + esc(p.n) + '</span></button>';
    return '<article class="card"><a class="card-media" href="product.html" tabindex="-1" aria-hidden="true">' + badges + media + '</a>' +
      '<div class="card-body"><h3 class="card-title"><a href="product.html">' + esc(p.n) + '</a></h3><p class="price">' + price + '</p><a class="ws" href="my-account.html">' + BI.lock + '<span>Log in to view wholesale price</span></a>' + btn + '</div></article>';
  }

  /* ---------- listings: shop, category, brand, search ---------- */
  var root = $('[data-listing]');
  if (root && window.BROWSHOP) {
    var D = window.BROWSHOP, mode = root.dataset.listing, PAGE = 24;
    var TOP = ['brows', 'pmu', 'lash-extensions', 'lashes', 'machines-power-supplies', 'needles-cartridges', 'paramedical', 'skin', 'waxing', 'eco-supplies', 'fine-line-tattoo', 'ppe-hygiene', 'ink-cups-holders-and-dispensers', 'numbing', 'skin-prep-sanitisation', 'training', 'clearance', 'last-chance', '24hr-sale', 'xmas-10-off', 'xmas-15-off', 'xmas-20-off', 'xmas-30-off', 'xmas-40-off', 'xmas-50-off'];
    var qs = new URLSearchParams(location.search);
    var st = {
      c: qs.get('c') || (mode === 'category' ? 'brow-henna' : ''),
      b: qs.getAll('b'), col: qs.getAll('col'), q: qs.get('q') || '',
      min: qs.get('min') || '', max: qs.get('max') || '', sort: qs.get('sort') || 'popularity', page: parseInt(qs.get('page') || '1', 10) || 1
    };
    if (mode === 'brand' && !st.b.length) st.b = ['popu'];
    var kids = {};
    Object.keys(D.c).forEach(function (k) { var p = D.c[k][1]; if (p) (kids[p] = kids[p] || []).push(k); });
    var cnt = { c: {}, b: {}, k: {} };
    D.p.forEach(function (p) {
      (p.c || []).forEach(function (c) { cnt.c[c] = (cnt.c[c] || 0) + 1; });
      (p.b || []).forEach(function (b) { cnt.b[b] = (cnt.b[b] || 0) + 1; });
      (p.k || []).forEach(function (k) { cnt.k[k] = (cnt.k[k] || 0) + 1; });
    });
    function chain(c) { var o = []; while (c && D.c[c]) { o.unshift(c); c = D.c[c][1]; } return o; }
    function titleCase(s) { return s.replace(/\b\w/g, function (m) { return m.toUpperCase(); }); }

    function matches() {
      var t = st.q.toLowerCase().split(/\s+/).filter(Boolean), mn = parseFloat(st.min), mx = parseFloat(st.max);
      return D.p.filter(function (p) {
        if (st.c && (p.c || []).indexOf(st.c) < 0) return false;
        if (st.b.length && !(p.b || []).some(function (b) { return st.b.indexOf(b) > -1; })) return false;
        if (st.col.length && !(p.k || []).some(function (k) { return st.col.indexOf(k) > -1; })) return false;
        if (t.length) { var n = p.n.toLowerCase(); if (!t.every(function (w) { return n.indexOf(w) > -1; })) return false; }
        if (!isNaN(mn) && !(p.lo >= mn)) return false;
        if (!isNaN(mx) && !(p.lo > 0 && p.lo <= mx)) return false;
        return true;
      });
    }
    function sorted(list) {
      var a = list.slice();
      if (st.sort === 'price-asc') a.sort(function (x, y) { return (x.lo || 1e9) - (y.lo || 1e9); });
      else if (st.sort === 'price-desc') a.sort(function (x, y) { return (y.lo || -1) - (x.lo || -1); });
      else if (st.sort === 'latest') a.sort(function (x, y) { return (y.w || 0) - (x.w || 0); });
      return a;
    }
    function sync() {
      var q = new URLSearchParams();
      if (st.c) q.set('c', st.c);
      st.b.forEach(function (b) { q.append('b', b); });
      st.col.forEach(function (b) { q.append('col', b); });
      ['q', 'min', 'max'].forEach(function (k) { if (st[k]) q.set(k, st[k]); });
      if (st.sort !== 'popularity') q.set('sort', st.sort);
      if (st.page > 1) q.set('page', st.page);
      var s = q.toString(); try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (e) {}
    }

    function head() {
      var h1 = $('[data-title]', root), cr = $('[data-crumbs]', root), sub = $('[data-subcats]', root), t, items;
      var li = function (l, h) { return h ? '<li><a href="' + h + '">' + esc(l) + '</a></li>' : '<li aria-current="page">' + esc(l) + '</li>'; };
      if (mode === 'category') {
        var ch = chain(st.c); t = ch.length ? D.c[st.c][0] : 'Shop';
        items = li('Home', 'index.html') + ch.slice(0, -1).map(function (c) { return li(D.c[c][0], 'category.html?c=' + c); }).join('') + li(t);
        sub.innerHTML = (kids[st.c] || []).map(function (k) { return '<a class="pill" href="category.html?c=' + k + '">' + esc(D.c[k][0]) + '</a>'; }).join('');
      } else if (mode === 'brand') {
        t = D.b[st.b[0]] || 'Shop'; items = li('Home', 'index.html') + li(t);
      } else if (mode === 'search') {
        t = 'Search results: “' + st.q + '”'; items = li('Home', 'index.html') + li('Shop', 'shop.html') + li('Search results for “' + st.q + '”');
      } else { t = 'Shop'; items = li('Home', 'index.html') + li('Shop'); }
      h1.textContent = t; cr.innerHTML = '<ol>' + items + '</ol>';
      document.title = t + ' – The Brow Shop NZ';
    }

    /* filters */
    function treeHTML(slugs, depth) {
      return '<ul class="tree depth-' + depth + '">' + slugs.map(function (c) {
        var open = st.c === c || chain(st.c).indexOf(c) > -1, k = kids[c] || [];
        var n = cnt.c[c] || 0;
        var a = '<button type="button" class="tree-link" data-cat="' + c + '"' + (st.c === c ? ' aria-current="true"' : '') + '>' + esc(D.c[c][0]) + '</button><span class="n">' + n + '</span>';
        if (!k.length) return '<li>' + a + '</li>';
        k = k.slice().sort(function (x, y) { return D.c[x][0].localeCompare(D.c[y][0]); });
        return '<li><details' + (open ? ' open' : '') + '><summary><span class="row">' + a + '</span></summary>' + treeHTML(k, depth + 1) + '</details></li>';
      }).join('') + '</ul>';
    }
    function buildFilters() {
      var f = $('[data-filters]', root);
      var tops = Object.keys(D.c).filter(function (k) { return !D.c[k][1] && k !== 'uncategorized'; });
      tops.sort(function (a, b) { var ia = TOP.indexOf(a), ib = TOP.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || D.c[a][0].localeCompare(D.c[b][0]); });
      var brs = Object.keys(D.b).filter(function (k) { return cnt.b[k]; }).sort(function (a, b) { return D.b[a].localeCompare(D.b[b]); });
      var cols = Object.keys(cnt.k).sort();
      f.innerHTML =
        '<div class="f-block"><label for="f-q" class="f-title">Search products…</label><div class="mini-search"><input id="f-q" type="search" value="' + esc(st.q) + '"><button class="btn" type="button" data-search>Search</button></div></div>' +
        '<div class="f-block"><h2 class="f-title">Filter by price</h2><div class="price-range"><div class="field"><label for="f-min">Min price</label><input id="f-min" type="number" min="0" inputmode="decimal" value="' + esc(st.min) + '"></div><div class="field"><label for="f-max">Max price</label><input id="f-max" type="number" min="0" inputmode="decimal" value="' + esc(st.max) + '"></div></div><button class="btn" type="button" data-price>Filter</button></div>' +
        '<div class="f-block"><h2 class="f-title">Product categories</h2>' + treeHTML(tops, 0) + '</div>' +
        '<div class="f-block"><h2 class="f-title">Brand</h2><ul class="checks scroll">' + brs.map(function (b) { return '<li><label class="check"><input type="checkbox" data-brand="' + b + '"' + (st.b.indexOf(b) > -1 ? ' checked' : '') + '><span>' + esc(D.b[b]) + '</span></label><span class="n">' + cnt.b[b] + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="f-block"><h2 class="f-title">Colour</h2><ul class="checks">' + cols.map(function (k) { return '<li><label class="check"><input type="checkbox" data-colour="' + esc(k) + '"' + (st.col.indexOf(k) > -1 ? ' checked' : '') + '><span>' + esc(titleCase(k)) + '</span></label><span class="n">' + cnt.k[k] + '</span></li>'; }).join('') + '</ul></div>';
    }
    function chips() {
      var c = [];
      if (st.c && mode !== 'category') c.push(['c', st.c, D.c[st.c] ? D.c[st.c][0] : st.c]);
      if (mode !== 'brand') st.b.forEach(function (b) { c.push(['b', b, D.b[b] || b]); });
      st.col.forEach(function (k) { c.push(['col', k, titleCase(k)]); });
      if (st.min || st.max) c.push(['price', '', '$' + (st.min || '0') + ' – ' + (st.max ? '$' + st.max : '')]);
      if (st.q && mode !== 'search') c.push(['q', '', '“' + st.q + '”']);
      var box = $('[data-chips]', root);
      box.innerHTML = c.map(function (x) { return '<button type="button" class="chip-x" data-rm="' + x[0] + '" data-v="' + esc(x[1]) + '">' + esc(x[2]) + '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg><span class="sr-only">Remove filter</span></button>'; }).join('') +
        (c.length ? '<button type="button" class="clear-all" data-clear-all>Clear all filters</button>' : '');
    }
    function pager(total) {
      var pages = Math.ceil(total / PAGE), box = $('[data-pager]', root);
      if (pages < 2) { box.innerHTML = ''; return; }
      var set = [1, pages, st.page - 1, st.page, st.page + 1].filter(function (n) { return n >= 1 && n <= pages; });
      set = set.filter(function (n, i) { return set.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
      var h = '', last = 0;
      if (st.page > 1) h += '<button type="button" data-page="' + (st.page - 1) + '" aria-label="Previous page">←</button>';
      set.forEach(function (n) {
        if (n - last > 1) h += '<span class="gap" aria-hidden="true">…</span>';
        h += n === st.page ? '<span aria-current="page">' + n + '</span>' : '<button type="button" data-page="' + n + '" aria-label="Page ' + n + '">' + n + '</button>';
        last = n;
      });
      if (st.page < pages) h += '<button type="button" data-page="' + (st.page + 1) + '" aria-label="Next page">→</button>';
      box.innerHTML = h;
    }
    function render(keepFilters) {
      head();
      var all = sorted(matches()), total = all.length, pages = Math.max(1, Math.ceil(total / PAGE));
      if (st.page > pages) st.page = pages;
      var from = (st.page - 1) * PAGE, slice = all.slice(from, from + PAGE);
      var cEl = $('[data-count]', root);
      cEl.textContent = total === 0 ? 'Showing 0 results' : total <= PAGE ? 'Showing all ' + total + ' results' : 'Showing ' + (from + 1) + '–' + (from + slice.length) + ' of ' + total + ' results';
      var g = $('[data-grid]', root);
      g.innerHTML = slice.length ? slice.map(function (p, i) { return cardHTML(p, i > 5); }).join('') :
        '<div class="empty wide"><p>Showing 0 results</p><button class="cta" type="button" data-clear-all>Clear filters</button></div>';
      pager(total); chips(); sync();
      $('#sort', root).value = st.sort;
      if (!keepFilters) buildFilters();
    }

    root.addEventListener('click', function (e) {
      var t = e.target.closest('button, a'); if (!t) return;
      if (t.dataset.cat) { st.c = st.c === t.dataset.cat ? '' : t.dataset.cat; if (mode === 'category' && !st.c) st.c = t.dataset.cat; st.page = 1; render(); return; }
      if (t.dataset.page) { st.page = +t.dataset.page; render(true); root.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
      if (t.hasAttribute('data-search')) { st.q = $('#f-q').value.trim(); st.page = 1; render(true); return; }
      if (t.hasAttribute('data-price')) { st.min = $('#f-min').value; st.max = $('#f-max').value; st.page = 1; render(true); return; }
      if (t.hasAttribute('data-clear-all')) { st.c = mode === 'category' ? st.c : ''; st.b = mode === 'brand' ? st.b : []; st.col = []; st.min = st.max = ''; if (mode !== 'search') st.q = ''; st.page = 1; render(); return; }
      if (t.dataset.rm) {
        var k = t.dataset.rm, v = t.dataset.v;
        if (k === 'c') st.c = ''; if (k === 'b') st.b = st.b.filter(function (x) { return x !== v; });
        if (k === 'col') st.col = st.col.filter(function (x) { return x !== v; });
        if (k === 'price') st.min = st.max = ''; if (k === 'q') st.q = '';
        st.page = 1; render(); return;
      }
    });
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'sort') { st.sort = t.value; st.page = 1; render(true); }
      if (t.dataset.brand) { st.b = t.checked ? st.b.concat(t.dataset.brand) : st.b.filter(function (x) { return x !== t.dataset.brand; }); st.page = 1; render(true); }
      if (t.dataset.colour) { st.col = t.checked ? st.col.concat(t.dataset.colour) : st.col.filter(function (x) { return x !== t.dataset.colour; }); st.page = 1; render(true); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'f-q') { e.preventDefault(); st.q = e.target.value.trim(); st.page = 1; render(true); }
      if (e.key === 'Enter' && (e.target.id === 'f-min' || e.target.id === 'f-max')) { e.preventDefault(); st.min = $('#f-min').value; st.max = $('#f-max').value; st.page = 1; render(true); }
    });
    var ft = $('.filters-toggle', root), fp = $('#filters');
    ft.addEventListener('click', function () {
      var o = fp.classList.toggle('is-open'); ft.setAttribute('aria-expanded', String(o)); ft.textContent = o ? 'Hide filters' : 'Show filters';
      document.body.classList.toggle('no-scroll', o && mqMobile.matches);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fp.classList.contains('is-open') && mqMobile.matches) ft.click(); });
    render();
  }

  /* ---------- product page ---------- */
  var pdp = $('[data-pdp]');
  if (pdp) {
    var hint = $('[data-hint]', pdp), clear = $('[data-clear]', pdp), qty = $('#qty');
    var radios = $$('input[name="colour"]', pdp);
    function chosen() { var r = radios.filter(function (x) { return x.checked; })[0]; return r ? r.value : ''; }
    radios.forEach(function (r) { r.addEventListener('change', function () { clear.hidden = false; hint.textContent = chosen(); hint.classList.remove('is-err'); }); });
    clear.addEventListener('click', function () { radios.forEach(function (r) { r.checked = false; }); clear.hidden = true; hint.textContent = 'Choose Colour'; });
    $$('[data-step]', pdp).forEach(function (b) { b.addEventListener('click', function () { qty.value = Math.max(1, (parseInt(qty.value, 10) || 1) + parseInt(b.dataset.step, 10)); }); });
    pdp.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = chosen(); if (!v) { hint.classList.add('is-err'); hint.textContent = 'Choose Colour'; radios[0].focus(); return; }
      var c = getCart(), id = pdp.dataset.id + '|' + v, f = c.filter(function (i) { return i.id === id; })[0], n = Math.max(1, parseInt(qty.value, 10) || 1);
      if (f) f.qty += n; else c.push({ id: id, name: pdp.dataset.name, variant: v, price: parseFloat(pdp.dataset.price), img: pdp.dataset.img, qty: n });
      setCart(c); toast('Added to cart: ' + pdp.dataset.name);
    });
    // mobile: sticky add-to-cart bar once the main button has scrolled out of view
    var bar2 = $('[data-buybar]'), row = $('.buy-row', pdp);
    if (bar2 && row) {
      bar2.hidden = false;
      var checkBar = function () { var r = row.getBoundingClientRect(); bar2.classList.toggle('is-on', r.bottom < 0); };
      window.addEventListener('scroll', checkBar, { passive: true }); checkBar();
      $('[data-buybar-add]', bar2).addEventListener('click', function () {
        if (!chosen()) { $('fieldset', pdp).scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); hint.classList.add('is-err'); hint.textContent = 'Choose Colour'; return; }
        pdp.requestSubmit();
      });
    }
  }

  /* ---------- cart, checkout, review ---------- */
  function lineHTML(i, withControls) {
    var img = '<img src="' + IMG + esc(i.img) + '" alt="" width="80" height="80">';
    var name = '<span class="li-name">' + esc(i.name) + (i.variant ? '<span class="li-var">' + esc(i.variant) + '</span>' : '') + '</span>';
    return img + name;
  }
  function renderCart(rootEl) {
    var c = getCart(), empty = $('[data-empty]', rootEl), filled = $('[data-filled]', rootEl);
    if (empty) empty.hidden = c.length > 0; if (filled) filled.hidden = c.length === 0;
    var sub = c.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
    $$('[data-subtotal]', rootEl).forEach(function (e) { e.textContent = money(sub); });
    var bar = $('[data-bar]', rootEl);
    if (bar) {
      var pct = Math.min(100, sub / 179 * 100), mt = $('[data-meter]', rootEl);
      bar.style.width = pct + '%';
      $('[data-barwrap]', rootEl).setAttribute('aria-valuenow', String(Math.min(179, Math.round(sub))));
      $('[data-sofar]', rootEl).textContent = money(sub);
      mt.classList.toggle('is-free', sub >= 179);
    }
    var rows = $('[data-rows]', rootEl);
    if (rows) rows.innerHTML = c.map(function (i, k) {
      return '<tr><td><div class="li">' + lineHTML(i) + '</div></td><td class="num" data-label="Price">' + money(i.price) + '</td>' +
        '<td data-label="Quantity"><div class="stepper sm"><button type="button" data-q="-1" data-k="' + k + '" aria-label="Decrease quantity of ' + esc(i.name) + '">&minus;</button><input type="number" min="1" value="' + i.qty + '" data-k="' + k + '" aria-label="Quantity of ' + esc(i.name) + '"><button type="button" data-q="1" data-k="' + k + '" aria-label="Increase quantity of ' + esc(i.name) + '">+</button></div></td>' +
        '<td class="num" data-label="Subtotal">' + money(i.price * i.qty) + '</td>' +
        '<td class="rm"><button type="button" class="link-btn" data-rm="' + k + '">Remove<span class="sr-only"> ' + esc(i.name) + '</span></button></td></tr>';
    }).join('');
    var mini = $('[data-mini]', rootEl);
    if (mini) mini.innerHTML = c.map(function (i) { return '<li><div class="li">' + lineHTML(i) + '</div><span class="num">' + money(i.price * i.qty) + '</span><span class="qty-badge">' + i.qty + '</span></li>'; }).join('');
    var ship = $('[data-shipping]', rootEl), tot = $('[data-total]', rootEl);
    if (ship && tot) {
      var sel = $('input[name="ship"]:checked', rootEl), from = sel && sel.value === 'exp' ? 14.99 : 9.99, free = sub >= 179;
      ship.textContent = free ? 'Free' : 'from ' + money(from); tot.textContent = money(sub + (free ? 0 : from));
    }
  }
  [$('[data-cart-page]'), $('[data-checkout]'), $('[data-review]')].forEach(function (r) {
    if (!r) return;
    renderCart(r);
    document.addEventListener('cart:change', function () { renderCart(r); });
    r.addEventListener('change', function (e) {
      if (e.target.name === 'ship') renderCart(r);
      if (e.target.matches('.stepper input')) { var c = getCart(); c[+e.target.dataset.k].qty = Math.max(1, parseInt(e.target.value, 10) || 1); setCart(c); }
    });
    r.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.q) { var c = getCart(), k = +b.dataset.k; c[k].qty = Math.max(1, c[k].qty + parseInt(b.dataset.q, 10)); setCart(c); }
      if (b.dataset.rm !== undefined && b.classList.contains('link-btn')) { var c2 = getCart(); c2.splice(+b.dataset.rm, 1); setCart(c2); }
    });
  });

  /* ---------- demo forms ---------- */
  $$('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      toast('Demo only: nothing was sent.');
    });
  });
})();
