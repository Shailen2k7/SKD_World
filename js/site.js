// SKD Group — shared behaviour (header, mobile menu, reveal, hero video)

// Google Tag Manager (visit measurement). Runs only on the real website: not in the CRM, the website
// editor (?cms=1) or on a test copy. Add ?gtm=1 to a page address to test it elsewhere.
// Advertising use is off; visitors in Europe and the UK are measured without cookies.
(function (w, d, id) {
  if (/[?&]cms=1\b/.test(location.search)) return;
  if (!/(^|\.)(skdgroup\.net|skdindia\.com)$/.test(location.hostname) && !/[?&]gtm=1\b/.test(location.search)) return;
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = w.gtag || gtag;
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH']
  });
  gtag('js', new Date());
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  var s = d.createElement('script'); s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  d.head.appendChild(s);
})(window, document, 'GTM-KGWZGB9D');

(function () {
  var header = document.querySelector('.site-header');
  var startsLight = header && header.classList.contains('light');
  function onScroll() {
    if (!header || startsLight) return;
    header.classList.toggle('solid', window.scrollY > 40 || document.documentElement.classList.contains('menu-open'));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // mobile menu: icons, call and WhatsApp buttons are added here, so the links in the pages stay plain
  var btn = document.querySelector('.menu-btn');
  var mnav = document.querySelector('.mobile-nav');
  if (btn && mnav) {
    var ICON = {
      'yamuna-expressway': '<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>',
      dholera: '<path d="M3 21h18M5 21V8l6-4v17M11 10h8v11M8 10v.01M8 14v.01M15 14v.01M15 17.500v.01"/>',
      anandvan: '<path d="M12 21v-8M12 16.500 9 14M12 3a5 5 0 0 0-4.600 7A4 4 0 0 0 8 17.500h8a4 4 0 0 0 .6-7.500A5 5 0 0 0 12 3z"/>',
      plots: '<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/><path d="M3.500 10h17M11 10v10.500"/>',
      blog: '<path d="M12 6.500C10 5 7 4.500 3.500 4.500v14c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500zM12 6.500v14"/>',
      about: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.500a6.500 6.500 0 0 1 3 5.500"/>',
      contact: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="m4 7.500 8 6 8-6"/>'
    };
    var links = mnav.querySelectorAll('a');
    links.forEach(function (a, i) {
      if (i === links.length - 1) { a.classList.add('m-cta'); return; } // "Book a site visit" is the main button
      var key = (a.getAttribute('href') || '').split(/[?#]/)[0].split('/').pop().replace(/\.html$/, '');
      if (ICON[key]) a.insertAdjacentHTML('afterbegin', '<span class="mi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[key] + '</svg></span>');
    });
    var quick = document.createElement('div'); quick.className = 'm-quick'; quick.setAttribute('data-no-cms', '');
    mnav.appendChild(quick);
    btn.innerHTML = '<i></i><i></i><i></i>';
    var root = document.documentElement;
    var setMenu = function (open) {
      if (open) { // copied each time, so a phone number changed in the CRM is used here too
        quick.innerHTML = '';
        [['.float .call', 'Call us', ''], ['.float .wa', 'WhatsApp', 'wa']].forEach(function (q) {
          var from = document.querySelector(q[0]); if (!from) return;
          var a = document.createElement('a'); a.href = from.getAttribute('href'); a.className = q[2];
          a.innerHTML = from.innerHTML; a.appendChild(document.createTextNode(q[1])); quick.appendChild(a);
        });
        mnav.scrollTop = 0;
      }
      mnav.classList.toggle('open', open);
      root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (header) header.classList.toggle('solid', open || window.scrollY > 40);
      [].forEach.call(document.body.children, function (el) { if (!el.contains(header) && el.tagName !== 'SCRIPT') el.inert = open; });
    };
    var isOpen = function () { return mnav.classList.contains('open'); };
    btn.addEventListener('click', function () { setMenu(!isOpen()); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { setMenu(false); btn.focus(); } });
    window.addEventListener('resize', function () { if (isOpen() && window.innerWidth > 960) setMenu(false); });
  }

  // mark current page in nav
  // (Netlify shortens about.html to /about, so compare the names without .html)
  var name = function (u) { return (u || '').split(/[?#]/)[0].split('/').pop().replace(/\.html$/, '') || 'index'; };
  var here = name(location.pathname);
  document.querySelectorAll('.nav a, .mobile-nav a').forEach(function (a) {
    if (name(a.getAttribute('href')) === here || (a.dataset.match || '').split(' ').map(name).indexOf(here) > -1 && a.dataset.match) a.classList.add('active');
  });

  // reveal on scroll
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  // make sure background videos play (muted autoplay)
  // Phones get the lighter file (<source media>); browsers that ignore `media` on <source> get it via JS.
  // Videos pause when off screen (smoother scrolling, less battery) and stay as a still poster in data-saver mode.
  var saveData = navigator.connection && navigator.connection.saveData;
  document.querySelectorAll('video[data-bg]').forEach(function (v) {
    v.muted = true; v.playsInline = true;
    if (saveData) { v.removeAttribute('autoplay'); v.preload = 'none'; return; }
    var small = window.matchMedia('(max-width: 760px)').matches;
    var srcs = v.querySelectorAll('source[media]');
    if (srcs.length && !small && v.currentSrc && v.currentSrc.indexOf('-m.mp4') > -1) {
      srcs.forEach(function (s) { s.remove(); }); v.load();
    }
    var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) play(); else v.pause(); });
      }, { threshold: 0.05 }).observe(v);
    } else play();
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else if (v.getBoundingClientRect().bottom > 0) play(); });
  });

  // simple tabs: <div data-tabs> <div class="tabs"><button data-tab="a">..</button></div> <div data-panel="a">..</div>
  document.querySelectorAll('[data-tabs]').forEach(function (box) {
    var btns = box.querySelectorAll('[data-tab]');
    var panels = box.querySelectorAll('[data-panel]');
    function show(id) {
      btns.forEach(function (b) { b.classList.toggle('on', b.dataset.tab === id); });
      panels.forEach(function (p) { p.hidden = p.dataset.panel !== id; });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.tab); }); });
    if (btns[0]) show(btns[0].dataset.tab);
  });

  // ---------- enquiries: save to Supabase, then offer WhatsApp ----------
  var MAIN = { 'Name': 'name', 'Phone': 'phone', 'WhatsApp': 'phone', 'Interested in': 'interest', 'Message': 'message' };

  function saveLead(form, kind) {
    var cfg = window.SKD_CONFIG || {};
    var row = { kind: kind, name: '', phone: '', interest: null, message: null, details: {}, page: location.pathname.slice(0, 200) };
    new FormData(form).forEach(function (v, k) {
      v = String(v).trim(); if (!v || k === 'company') return;
      if (MAIN[k]) row[MAIN[k]] = v; else row.details[k] = v;
    });
    if (form.querySelector('[name="company"]') && form.querySelector('[name="company"]').value) return Promise.resolve('skipped'); // bot trap
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return Promise.resolve('not-configured');
    return fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/leads', {
      method: 'POST',
      headers: { 'apikey': cfg.supabaseAnonKey, 'Authorization': 'Bearer ' + cfg.supabaseAnonKey, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify(row)
    }).then(function (r) { return r.ok ? 'saved' : 'error'; }).catch(function () { return 'error'; });
  }
  window.SKD_saveLead = saveLead;

  function addTrap(form) {
    if (form.querySelector('[name="company"]')) return;
    var i = document.createElement('input');
    i.name = 'company'; i.tabIndex = -1; i.autocomplete = 'off'; i.setAttribute('aria-hidden', 'true');
    i.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(i);
  }

  function addConsent(form) {
    if (form.querySelector('.form-consent')) return;
    var c = document.createElement('p');
    c.className = 'form-consent';
    c.innerHTML = 'By sending this, you agree that SKD Group may call or WhatsApp you about your enquiry. See our <a href="privacy.html">Privacy Policy</a>.';
    var btn = form.querySelector('[type="submit"]');
    if (btn && btn.parentNode === form) btn.insertAdjacentElement('afterend', c); else form.appendChild(c);
  }

  function handleForm(form, kind, intro) {
    addTrap(form);
    addConsent(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type="submit"]');
      if (btn) { btn.disabled = true; btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = 'Sending…'; }
      var lines = [];
      new FormData(form).forEach(function (v, k) { if (v && k !== 'company') lines.push(k + ': ' + v); });
      var url = 'https://wa.me/' + (window.SKD_CMS ? window.SKD_CMS.wa() : '919091010909') + '?text=' + encodeURIComponent(intro + '\n' + lines.join('\n'));
      saveLead(form, kind).then(function (state) {
        if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; }
        var done = form.querySelector('.sent');
        if (!done) { done = document.createElement('div'); done.className = 'sent'; form.appendChild(done); }
        var msg = state === 'saved'
          ? 'Thank you. We have your details and will call you within a working day. For a faster reply, message us on WhatsApp too.'
          : 'Thank you. Tap below to send your details to us on WhatsApp.';
        done.innerHTML = '<p style="margin:18px 0 10px;font-weight:600">' + msg + '</p>';
        var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.className = 'btn btn-wa'; a.style.width = '100%'; a.textContent = 'Send on WhatsApp';
        done.appendChild(a);
        if (state === 'saved') form.reset(); else a.click();
      });
    });
  }

  document.querySelectorAll('form[data-whatsapp]').forEach(function (f) {
    handleForm(f, 'site_visit', 'Hello SKD Group, I would like to book a site visit.');
  });
  var upd = document.getElementById('updates-form');
  if (upd) handleForm(upd, 'updates', 'Hello SKD Group, please add me to your WhatsApp updates.');

  // premium WhatsApp buttons
  var WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.43 9.43 0 1 1 7.99 4.42zm8.02-17.45A11.27 11.27 0 0 0 12.04.75C5.8.75.73 5.82.72 12.06c0 1.99.52 3.94 1.51 5.66L.63 23.25l5.66-1.48a11.3 11.3 0 0 0 5.75 1.46h.01c6.24 0 11.31-5.07 11.32-11.31a11.25 11.25 0 0 0-3.31-7.87z"/></svg>';
  function waButton(el) {
    if (el.classList.contains('btn-wa') && el.querySelector('.wa-ic')) return;
    el.classList.remove('btn-primary', 'btn-ghost', 'btn-sage', 'btn-glass', 'btn-white');
    el.classList.add('btn-wa');
    var old = el.querySelector('svg'); if (old) old.remove();
    el.insertAdjacentHTML('afterbegin', '<span class="wa-ic">' + WA_ICON + '</span>');
    if (!el.target) { el.target = '_blank'; el.rel = 'noopener'; }
  }
  window.SKD_waButtons = function (root) { (root || document).querySelectorAll('a.btn[href*="wa.me"]').forEach(waButton); };
  window.SKD_waButtons();
  new MutationObserver(function (m) { m.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches('a.btn[href*="wa.me"]')) waButton(n); else if (n.querySelectorAll) window.SKD_waButtons(n); } }); }); }).observe(document.body, { childList: true, subtree: true });

  // Christmas touches (js/festive.js): on until the end of 1 January 2027, India time, then off by itself.
  // Add ?festive=1 to a page address to see them at any time.
  if ((Date.now() < Date.parse('2027-01-02T00:00:00+05:30') || /[?&]festive=1\b/.test(location.search)) && !/[?&]cms=1\b/.test(location.search)) {
    var me = document.querySelector('script[src*="js/site.js"]'), fx = document.createElement('script');
    fx.src = me.getAttribute('src').split('js/site.js')[0] + 'js/festive.js?v=1'; document.body.appendChild(fx);
  }

  var y = document.querySelector('[data-year]'); if (y) y.textContent = new Date().getFullYear();
})();
