/* SKD Group: shows the text and photo changes made in the CRM (Website section).
   The pages keep their own text; only what was changed is fetched and swapped in. If the database cannot be
   reached, the page simply shows its original text. Values are only ever set as plain text, never as HTML.
   Loaded after config.js and before site.js. */
(function () {
  'use strict';
  var cfg = window.SKD_CONFIG || {}, PHONE = '919091010909', EMAIL = 'info@skdpropworld.com';
  var page = location.pathname.split('/').pop() || 'index.html'; if (page.indexOf('.') < 0) page += '.html';
  var editing = false;
  try { editing = window.parent !== window && /[?&]cms=1\b/.test(location.search) && window.parent.location.origin === location.origin; } catch (e) { /* framed by another site */ }

  var clean = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };
  function hash(s) { // cyrb53
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  var okImg = function (v) { return /^(https:\/\/|assets\/)/.test(v) || (editing && /^blob:/.test(v)) || (!cfg.supabaseUrl && /^data:image\//.test(v)); };
  var okLink = function (v) { return /^(https:\/\/|mailto:|tel:|#|[a-z0-9-]+\.html)/.test(v); };

  /* ---------- find everything that can be changed ---------- */
  var items = [], byNode = new Map(), SHARED = '.site-header,.site-footer,.float', SKIP = 'script,style,svg,noscript,select,textarea,[data-year],[data-no-cms]';
  function add(it) { it.page = it.el && it.el.closest(SHARED) ? '*' : page; it.id = it.page + '|' + it.key; items.push(it); return it; }
  function collect() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var t = clean(n.nodeValue), p = n.parentElement;
      if (!/[A-Za-z0-9\u0900-\u097F]/.test(t) || p.closest(SKIP)) continue;
      byNode.set(n, add({ kind: 'text', key: 't:' + hash(t), node: n, el: p, orig: t, pre: /^\s*/.exec(n.nodeValue)[0], post: /\s*$/.exec(n.nodeValue)[0], last: n.nodeValue }));
    }
    document.querySelectorAll('img').forEach(function (el) {
      var src = el.getAttribute('src') || ''; if (!src || src.indexOf('assets/brand/') > -1 || el.closest('[data-no-cms]')) return;
      var h = hash(src.split('?')[0]), alt = el.getAttribute('alt') || '';
      byNode.set(el, [add({ kind: 'photo', key: 'i:' + h, el: el, orig: src, last: src }), add({ kind: 'alt', key: 'a:' + h, el: el, orig: alt, last: alt })]);
    });
    document.querySelectorAll('a[href]').forEach(function (el) {
      var raw = el.getAttribute('href'), href = raw.replace(/^\/(?=[?#]|$)/, 'index.html').replace(/^\/([a-z0-9-]+)(?=[?#]|$)/, '$1.html').replace(/^\/(?=[a-z])/, ''); // Netlify shortens about.html to /about
      byNode.set(el, add({ kind: 'link', key: 'l:' + hash(href + '|' + clean(el.textContent)), el: el, orig: href, slash: raw.charAt(0) === '/' ? '/' : '', raw: raw, last: raw }));
    });
    var d = document.querySelector('meta[name=description]');
    items.push({ kind: 'title', key: 'm:title', page: page, id: page + '|m:title', orig: document.title, last: document.title });
    if (d) items.push({ kind: 'desc', key: 'm:desc', page: page, id: page + '|m:desc', el: d, orig: d.content });
  }

  /* ---------- put changes on the page ---------- */
  var V = {}, ld = [].map.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) { return [s, s.textContent]; });
  var detail = function (k, d) { return V['*|d:' + k] || d; };
  function showPhone(p) { return /^91\d{10}$/.test(p) ? '+91 ' + p.slice(2, 7) + ' ' + p.slice(7) : '+' + p; }
  function fix(s) { // contact details are kept in one place and used everywhere
    var ph = detail('phone', PHONE), wa = detail('whatsapp', PHONE), em = detail('email', EMAIL);
    if (ph !== PHONE) s = s.replace(/\+91[ -]?90910[ -]?10909/g, function (m) { return /^\+91\d/.test(m) ? '+' + ph : showPhone(ph); });
    if (wa !== PHONE) s = s.replace('wa.me/' + PHONE, 'wa.me/' + wa);
    if (em !== EMAIL) s = s.split(EMAIL).join(em);
    return s;
  }
  function tidy(el) { // an item left empty disappears instead of leaving a gap
    for (var i = 0; el && i < 4 && !el.matches('section,main,body,header,footer,form'); i++, el = el.parentElement) {
      var gone = !clean(el.textContent) && !el.querySelector('img,svg,video,iframe,input');
      if (gone && !editing) { if (!el.hasAttribute('data-cms-off')) { el.setAttribute('data-cms-off', el.style.display); el.style.display = 'none'; } }
      else if (el.hasAttribute('data-cms-off')) { el.style.display = el.getAttribute('data-cms-off'); el.removeAttribute('data-cms-off'); }
      if (!gone && i) break;
    }
  }
  function apply(map) {
    V = map; var said = {};
    items.forEach(function (it) {
      var v = V[it.id], has = v !== undefined && v !== null, out;
      if (it.kind === 'text') {
        out = has ? clean(v) : it.orig; out = fix(out); if (has) said[it.orig] = out;
        out = out ? it.pre + out + it.post : '';
        if (it.last === out || it.node.nodeValue !== it.last) return; // same already, or the page itself changed it
        it.node.nodeValue = it.last = out; tidy(it.el);
      } else if (it.kind === 'photo') {
        out = has && okImg(v) ? v : it.orig; if (it.last === out) return;
        it.el.onerror = out === it.orig ? null : function () { it.el.onerror = null; it.el.src = it.last = it.orig; };
        it.el.src = it.last = out;
      } else if (it.kind === 'alt') { out = has ? v : it.orig; if (it.last !== out) it.el.alt = it.last = out;
      } else if (it.kind === 'link') { out = has && okLink(v) ? v : it.orig; out = out === it.orig ? fix(it.raw) : fix(out); if (out !== it.raw && /^[a-z0-9-]+\.html/.test(out)) out = it.slash + out; if (it.last === out || it.el.getAttribute('href') !== it.last) return; it.el.setAttribute('href', it.last = out);
      } else if (it.kind === 'title') { out = has && v ? v : it.orig; if (it.last !== out) document.title = it.last = out; // a blog article sets its own title
      } else if (it.kind === 'desc') it.el.content = has && v ? v : it.orig;
    });
    if (detail('whatsapp', PHONE) !== PHONE) document.querySelectorAll('a[href*="wa.me/' + PHONE + '"]').forEach(function (a) { a.href = fix(a.getAttribute('href')); }); // links added by the page itself
    if (!editing) ld.forEach(function (x) { // keep Google's copy of the questions and contact details the same as the page
      try {
        var walk = function (o) { if (typeof o === 'string') { var s = said[clean(o)]; return fix(s === undefined ? o : s); } if (Array.isArray(o)) return o.map(walk); if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { r[k] = walk(o[k]); }); return r; } return o; };
        x[0].textContent = JSON.stringify(walk(JSON.parse(x[1])));
      } catch (e) { /* leave as it is */ }
    });
  }
  function toMap(rows) { var m = {}; (Array.isArray(rows) ? rows : []).forEach(function (r) { if (r.page === '*' || r.page === page) m[r.page + '|' + r.key] = r.value; }); return m; }

  window.SKD_CMS = { wa: function () { return detail('whatsapp', PHONE); }, phone: PHONE, email: EMAIL };
  try { collect(); } catch (e) { console.error(e); return; }

  if (editing) return editor();
  var CK = 'skd-cms-' + page, cached = null;
  try { cached = JSON.parse(localStorage.getItem(cfg.supabaseUrl ? CK : 'skd-cms-demo')); } catch (e) { /* private window */ }
  try { apply(toMap(cached || window.SKD_CONTENT)); } catch (e) { console.error(e); } // what we already know, before the page is seen
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.fetch) return;
  fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/site_content?select=page,key,value&page=in.(%22*%22,%22' + encodeURIComponent(page) + '%22)', { headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey } })
    .then(function (r) { if (!r.ok) throw new Error('content ' + r.status); return r.json(); })
    .then(function (rows) { apply(toMap(rows)); try { localStorage.setItem(CK, JSON.stringify(rows)); } catch (e) { /* private window */ } })
    .catch(function () { /* keep the original page */ });

  /* ---------- inside the CRM: point at things to change them ---------- */
  function editor() {
    var st = document.createElement('style');
    st.textContent = '.reveal{opacity:1!important;transform:none!important}.ticker-track,.float-a,.float-b{animation:none!important}body{cursor:default}a,button,img{cursor:pointer!important}' +
      '.cms-box{position:fixed;z-index:2147483647;pointer-events:none;border-radius:8px;display:none}.cms-box.h{border:2px dashed #EE8A2E}.cms-box.s{border:3px solid #EE8A2E;box-shadow:0 0 0 4px rgba(238,138,46,.25)}';
    document.head.appendChild(st);
    var box = function (c) { var b = document.createElement('div'); b.className = 'cms-box ' + c; document.body.appendChild(b); return b; };
    var H = box('h'), S = box('s'), over = null, sel = null, onPick = function () {};
    var live = function (it) { return it.node.isConnected && it.node.nodeValue === it.last; };
    var texts = function (el) { var out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) { var it = byNode.get(n); if (it && live(it)) out.push(it); } return out; };
    var direct = function (el) { return [].some.call(el.childNodes, function (n) { var it = n.nodeType === 3 && byNode.get(n); return it && live(it); }); };
    function find(x, y) {
      var stack = document.elementsFromPoint(x, y).filter(function (e) { return e !== document.body && e !== document.documentElement; }), top = stack[0]; if (!top) return null;
      var a = top.closest('a[href]'), link = a && byNode.get(a), el = top, got = null;
      if (!clean(top.textContent)) for (var u = top, k = 0; u && k < 5; u = u.parentElement, k++) if (direct(u)) { el = u; break; } // an icon or dot next to a text
      var own = [].some.call(top.childNodes, function (n) { return n.nodeType === 3 && /[A-Za-z0-9]/.test(n.nodeValue); });
      if (own && !direct(top)) return { el: top, texts: [], none: 'auto' }; // written by the page itself, such as plot numbers
      if (direct(el)) {
        while (/^(B|STRONG|EM|I|SPAN|SMALL|U)$/.test(el.tagName) && el.parentElement && direct(el.parentElement)) el = el.parentElement;
        got = { el: el, texts: texts(el) };
      } else {
        var img = stack.filter(function (e) { return e.tagName === 'IMG' && byNode.get(e); })[0];
        if (img) got = { el: img, texts: [], photo: byNode.get(img)[0], alt: byNode.get(img)[1] };
        else if (top.tagName !== 'VIDEO') { var t = texts(top); if (t.length && t.length <= 6) got = { el: top, texts: t }; }
      }
      if (!got) return { el: top, texts: [], none: top.tagName === 'VIDEO' || stack.some(function (e) { return e.tagName === 'VIDEO'; }) ? 'video' : /[A-Za-z0-9]/.test(top.textContent) && !texts(top).length ? 'auto' : 'empty' };
      if (link) got.link = link;
      return got;
    }
    function place(b, el) { if (!el || !el.isConnected) { b.style.display = 'none'; return; } var r = el.getBoundingClientRect(); b.style.display = r.width ? 'block' : 'none'; b.style.left = r.left - 5 + 'px'; b.style.top = r.top - 5 + 'px'; b.style.width = r.width + 10 + 'px'; b.style.height = r.height + 10 + 'px'; }
    var draw = function () { place(H, over); place(S, sel); };
    addEventListener('mousemove', function (e) { var f = find(e.clientX, e.clientY); over = f && !f.none ? f.el : null; draw(); });
    document.documentElement.addEventListener('mouseleave', function () { over = null; draw(); });
    addEventListener('scroll', draw, true); addEventListener('resize', draw); setInterval(draw, 400);
    addEventListener('click', function (e) {
      if (e.target.closest('a[href],[type=submit]')) e.preventDefault();
      var f = find(e.clientX, e.clientY); if (!f) return;
      sel = f.none ? null : f.el; draw(); onPick(f);
    }, true);
    addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); }, true);
    var api = window.SKD_CMS;
    api.ready = true; api.page = page; api.items = items;
    api.set = function (map) { apply(map); draw(); };
    api.onPick = function (f) { onPick = f; };
    api.clear = function () { sel = null; draw(); };
    api.show = function (id) { // scroll to a changed item
      var it = items.filter(function (i) { return i.id === id && i.el && i.el.isConnected && i.kind !== 'desc'; })[0]; if (!it) return null;
      var r = it.el.getBoundingClientRect(), g; scrollTo({ top: scrollY + r.top - innerHeight / 2 + Math.min(r.height, innerHeight) / 2, behavior: 'instant' });
      if (it.kind === 'text') { var el = it.el; while (/^(B|STRONG|EM|I|SPAN|SMALL|U)$/.test(el.tagName) && direct(el.parentElement)) el = el.parentElement; g = { el: el, texts: texts(el) }; if (g.texts.indexOf(it) < 0) g.texts.push(it); }
      else if (it.kind === 'link') g = { el: it.el, texts: texts(it.el) }; else { g = { el: it.el, texts: [], photo: byNode.get(it.el)[0], alt: byNode.get(it.el)[1] }; }
      var a = it.el.closest('a[href]'); if (a && byNode.get(a)) g.link = byNode.get(a);
      sel = r.width ? g.el : null; draw(); return g;
    };
    api.count = function (id) { return items.filter(function (i) { return i.id === id && i.el && i.el.isConnected; }).length; };
    api.fix = fix;
  }
})();
