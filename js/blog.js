/* SKD Group blog: the list (blog.html) and one article (article.html, shown at /blog/name-of-the-article).
   On the live site the edge function has usually put the content in the page already; this fills it in when it has not. */
(function () {
  'use strict';
  var B = window.SKDBlog, cfg = window.SKD_CONFIG || {}, LIVE = !!(cfg.supabaseUrl && cfg.supabaseAnonKey), $ = function (id) { return document.getElementById(id); };
  var demo = function () { var r = []; try { r = JSON.parse(localStorage.getItem('skd-blog-demo')) || []; } catch (e) { /* empty */ } var now = new Date().toISOString(); return r.filter(function (p) { return p.status === 'published' && p.published_at <= now; }).sort(function (a, b) { return a.published_at < b.published_at ? 1 : -1; }); };
  var api = LIVE ? B.api(cfg) : { list: function () { return Promise.resolve(demo()); }, one: function (s) { return Promise.resolve(demo().filter(function (p) { return p.slug === s; })[0] || null); } };
  var none = function (title, text, btns) { return '<div class="bl-none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22zM20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22z"/></svg><h2>' + title + '</h2><p>' + text + '</p>' + (btns ? '<div class="btn-row">' + btns + '</div>' : '') + '</div>'; };

  /* ---------- list ---------- */
  function list() {
    var box = $('bl-out'), tabs = $('bl-tabs'), q = $('bl-q'), all = [], topic = new URLSearchParams(location.search).get('topic') || '', N = 9, shown = N;
    function draw() {
      var t = q.value.trim().toLowerCase(), rows = all.filter(function (p) { return (!topic || p.category === topic) && (!t || [p.title, p.excerpt, p.category, p.author].join(' ').toLowerCase().indexOf(t) > -1); });
      tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === topic); });
      if (!all.length) { box.innerHTML = none('Our First Articles Are on the Way', 'Until then, see the plots we have today or ask us anything about land.', '<a class="btn btn-primary" href="plots.html">See available plots</a><a class="btn btn-ghost" href="contact.html">Contact us</a>'); return; }
      if (!rows.length) { box.innerHTML = none('No Articles Found', 'Try another word or topic.', '<button type="button" class="btn btn-ghost" data-all>Show all articles</button>'); return; }
      var plainView = !t && !topic, s = plainView ? B.split(rows) : { top: null, rest: rows }, part = s.rest.slice(0, shown);
      box.innerHTML = (s.top ? B.card(s.top, true) : '') + (part.length ? '<div class="bl-list">' + part.map(function (p) { return B.card(p); }).join('') + '</div>' : '') + (s.rest.length > shown ? '<div class="bl-foot"><button type="button" class="btn btn-ghost" data-more>Show more articles</button></div>' : '');
    }
    function start(rows) {
      all = rows; var cats = []; all.forEach(function (p) { if (p.category && cats.indexOf(p.category) < 0) cats.push(p.category); });
      if (topic && cats.indexOf(topic) < 0) topic = '';
      tabs.innerHTML = cats.length > 1 ? [''].concat(cats.sort()).map(function (c) { return '<button type="button" data-t="' + B.esc(c) + '" aria-pressed="false">' + (B.esc(c) || 'All articles') + '</button>'; }).join('') : '';
      q.closest('.bl-q').hidden = !all.length; draw();
    }
    tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; topic = b.dataset.t; shown = N; history.replaceState(null, '', location.pathname + (topic ? '?topic=' + encodeURIComponent(topic) : '')); draw(); b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    q.addEventListener('input', function () { shown = N; draw(); });
    q.closest('form').addEventListener('submit', function (e) { e.preventDefault(); q.blur(); });
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-more]')) { var at = shown; shown += N; draw(); var c = box.querySelectorAll('.bl-list .bl-card')[at]; if (c) c.focus({ preventScroll: true }); }
      if (e.target.closest('[data-all]')) { q.value = ''; topic = ''; draw(); }
    });
    if (window.SKD_POSTS) start(window.SKD_POSTS); else api.list().then(start).catch(function (e) { console.error(e); start([]); });
  }

  /* ---------- one article ---------- */
  function wire(p) {
    var box = $('post'), bar = box.querySelector('.bl-bar i'), doc = box.querySelector('.bl-doc'), links = [].slice.call(box.querySelectorAll('.bl-toc a')), parts = links.map(function (a) { return $(a.dataset.part); });
    function onScroll() {
      var r = doc.getBoundingClientRect(), end = r.height - innerHeight * .6, done = Math.min(1, Math.max(0, -(r.top - innerHeight * .4) / Math.max(1, end)));
      bar.style.transform = 'scaleX(' + done + ')';
      var at = -1; parts.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 150) at = i; });
      links.forEach(function (a, i) { a.classList.toggle('on', i === Math.max(0, at)); });
    }
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-part]'), c = e.target.closest('[data-copy]'), y = e.target.closest('[data-yt]');
      if (a) { e.preventDefault(); var d = a.closest('details'); if (d) d.open = false; $(a.dataset.part).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); history.replaceState(null, '', location.pathname + location.search + '#' + a.dataset.part); }
      if (c && navigator.clipboard) navigator.clipboard.writeText(c.dataset.copy).then(function () { c.classList.add('ok'); c.setAttribute('aria-label', 'Link copied'); c.title = 'Link copied'; setTimeout(function () { c.classList.remove('ok'); c.setAttribute('aria-label', 'Copy link'); c.title = ''; }, 1800); });
      if (y && !e.metaKey && !e.ctrlKey) { e.preventDefault(); var f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + y.dataset.yt + '?autoplay=1&rel=0'; f.title = 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; y.replaceWith(f); }
    });
    if (window.SKD_waButtons) window.SKD_waButtons(box);
    if (/^#part-\d+$/.test(location.hash) && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
  }
  function setHead(p) {
    var h = B.head(p); document.title = h.title;
    document.head.querySelectorAll('meta[name="description"],link[rel="canonical"],meta[name="robots"],meta[property^="og:"],meta[property^="article:"],meta[name="twitter:card"]').forEach(function (m) { m.remove(); });
    document.head.insertAdjacentHTML('beforeend', h.html);
  }
  function noindex() { var m = document.querySelector('meta[name="robots"]') || document.head.appendChild(document.createElement('meta')); m.name = 'robots'; m.content = 'noindex'; }
  function missing() {
    noindex(); document.title = 'Article Not Found · SKD Group';
    $('post').innerHTML = '<div class="wrap bl-wait">' + none('This Article Is Not Here', 'It may have been moved or taken down.', '<a class="btn btn-primary" href="blog.html">See all articles</a>') + '</div>';
  }
  function article() {
    var box = $('post'), slug = decodeURIComponent(location.pathname.replace(/\/$/, '').split('/').pop()), pv = /[?&]preview=1\b/.test(location.search);
    if (pv) {
      var p = null; try { p = JSON.parse(localStorage.getItem('skd-blog-preview')); } catch (e) { /* none */ }
      if (!p) return missing();
      noindex(); document.title = 'Preview: ' + p.title; box.innerHTML = B.article(p, []) + '<div class="bl-pv">Preview. Only you can see this page</div>'; return wire(p);
    }
    if (window.SKD_POST === 0) return missing();
    if (box.querySelector('.bl-doc')) return wire();
    if (/^article(\.html)?$/.test(slug) || slug === 'blog') return location.replace('/blog');
    api.one(slug).then(function (p) {
      if (!p) return missing();
      return api.list(30).catch(function () { return []; }).then(function (l) { box.innerHTML = B.article(p, B.related(p, l)); setHead(p); wire(p); });
    }).catch(function (e) { console.error(e); $('post').innerHTML = '<div class="wrap bl-wait">' + none('This Page Could Not Load', 'Please check your internet and try again.', '<a class="btn btn-primary" href="blog.html">All articles</a>') + '</div>'; });
  }
  if ($('post')) article(); else if ($('bl-out')) list();
})();
