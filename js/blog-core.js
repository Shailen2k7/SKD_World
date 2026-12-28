/* SKD Group blog: turns a saved post into HTML. Shared by blog.html, article.html, the CRM and the Netlify
   edge function (netlify/edge-functions/blog.js), so a post looks the same everywhere.
   A post body is a list of plain blocks, never HTML. Everything is escaped here, so a post cannot run code.
   Blocks: {k:'p'|'h2'|'h3'|'quote'|'note', c:runs}  {k:'ul'|'ol', items:[runs]}  {k:'img', src, alt, cap, w, h}
           {k:'video', id, cap}  {k:'hr'}      runs: [{t:text, b:1, i:1, u:link}] */
(function (G) {
  'use strict';
  var SITE = 'https://www.skdgroup.net', WA = '919091010909';
  var COLS = 'id,slug,title,excerpt,category,author,cover_url,cover_alt,cover_art,minutes,published_at,updated_at,featured';
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var img = function (u) { return /^(https:\/\/|assets\/|data:image\/(jpeg|png|webp);)/.test(u || '') ? u : ''; };
  var link = function (u) { u = String(u || '').trim(); return /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d\s-]+|\/(?!\/)[^\s]*|[a-z0-9-]+\.html([#?][^\s]*)?)$/i.test(u) ? u : ''; };
  var ytId = function (u) { var m = String(u || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/) || String(u || '').match(/^([\w-]{11})$/); return m ? m[1] : ''; };
  var text = function (c) { return (c || []).map(function (r) { return r.t; }).join(''); };
  var arr = function (b) { return Array.isArray(b) ? b.filter(function (x) { return x && typeof x === 'object'; }) : []; };
  var ICON = {
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.2-1.5 1.5-1.5h1.6V4.3A21 21 0 0 0 14.4 4.2c-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21z"/></svg>',
    li: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.9 8.7H3.9V20h3zM5.4 3.9a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM20.1 13.5c0-3-1.6-5-4.2-5-1.5 0-2.5.8-3 1.6V8.7h-3V20h3v-6c0-1.5.7-2.7 2.2-2.7s2 1.2 2 2.7v6h3z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17"/></svg>'
  };

  function runs(c) {
    return (c || []).map(function (r) {
      var h = esc(r.t).replace(/\n/g, '<br>'), u = link(r.u); if (!h) return '';
      if (r.i) h = '<em>' + h + '</em>'; if (r.b) h = '<strong>' + h + '</strong>';
      if (u) { var out = /^https?:/i.test(u) && !/^https?:\/\/(www\.)?(skdgroup\.net|skdindia\.com)(\/|$)/i.test(u); h = '<a href="' + esc(u) + '"' + (out ? ' target="_blank" rel="noopener"' : '') + '>' + h + '</a>'; }
      return h;
    }).join('');
  }
  function body(blocks) {
    var out = [], b = arr(blocks), n = 0;
    for (var i = 0; i < b.length; i++) {
      var x = b[i], k = x.k;
      if (k === 'h2' || k === 'h3') { if (text(x.c).trim()) out.push('<' + k + (k === 'h2' ? ' id="part-' + (++n) + '"' : '') + '>' + runs(x.c) + '</' + k + '>'); }
      else if (k === 'p') { if (text(x.c).trim()) out.push('<p>' + runs(x.c) + '</p>'); }
      else if (k === 'quote' || k === 'note') { // lines that follow each other belong together
        var ps = []; for (; i < b.length && b[i].k === k; i++) if (text(b[i].c).trim()) ps.push('<p>' + runs(b[i].c) + '</p>'); i--;
        if (ps.length) out.push(k === 'quote' ? '<blockquote>' + ps.join('') + '</blockquote>' : '<div class="bl-note">' + ps.join('') + '</div>');
      }
      else if (k === 'ul' || k === 'ol') { var li = (x.items || []).filter(function (c) { return text(c).trim(); }); if (li.length) out.push('<' + k + '>' + li.map(function (c) { return '<li>' + runs(c) + '</li>'; }).join('') + '</' + k + '>'); }
      else if (k === 'img' && img(x.src)) out.push('<figure><img src="' + esc(img(x.src)) + '" alt="' + esc(x.alt || x.cap) + '"' + (x.w && x.h ? ' width="' + (+x.w || 0) + '" height="' + (+x.h || 0) + '"' : '') + ' loading="lazy" decoding="async">' + (x.cap ? '<figcaption>' + esc(x.cap) + '</figcaption>' : '') + '</figure>');
      else if (k === 'video' && /^[\w-]{11}$/.test(x.id || '')) out.push('<figure><a class="vid" data-yt="' + x.id + '" href="https://www.youtube.com/watch?v=' + x.id + '" target="_blank" rel="noopener" aria-label="Play video' + (x.cap ? ': ' + esc(x.cap) : '') + '"><img src="https://i.ytimg.com/vi/' + x.id + '/hqdefault.jpg" alt="" loading="lazy"><span class="play"></span></a>' + (x.cap ? '<figcaption>' + esc(x.cap) + '</figcaption>' : '') + '</figure>');
      else if (k === 'hr') out.push('<hr>');
    }
    return out.join('\n');
  }
  var plain = function (blocks) { return arr(blocks).map(function (x) { return x.items ? x.items.map(text).join(' ') : text(x.c); }).join(' ').replace(/\s+/g, ' ').trim(); };
  var toc = function (blocks) { return arr(blocks).filter(function (x) { return x.k === 'h2' && text(x.c).trim(); }).map(function (x, i) { return ['part-' + (i + 1), text(x.c).trim()]; }); };
  var minutes = function (blocks) { var w = plain(blocks); return Math.max(1, Math.round((w ? w.split(' ').length : 0) / 200)); };
  var date = function (ts) { var d = new Date(ts); return isNaN(d) || !ts ? '' : new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' }).format(d); };
  var slugify = function (s) { return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, ''); };
  var url = function (slug) { return '/blog/' + encodeURIComponent(slug); };
  var first = function (n) { return (String(n || 'SKD Group').replace(/^(er|dr|mr|mrs|ms)\.?\s+/i, '').trim()[0] || 'S').toUpperCase(); };
  var cover = function (p, attrs) { var u = img(p.cover_url); return u ? '<img src="' + esc(u) + '" alt="' + esc(p.cover_alt) + '" ' + (attrs || 'loading="lazy" decoding="async"') + '>' : '<span class="bl-nocover" aria-hidden="true"><img src="assets/brand/skd-mark.png" alt="" loading="lazy"></span>'; };
  var art = function (p) { return p.cover_art && img(p.cover_url) ? '<span class="img-note">Artist\'s impression</span>' : ''; };
  var time = function (p) { return (p.published_at ? '<time datetime="' + esc(p.published_at) + '">' + esc(date(p.published_at)) + '</time>' : '<span>Not published yet</span>') + '<i></i><span>' + (+p.minutes || 1) + ' min read</span>'; };

  function card(p, big) {
    return '<a class="bl-card' + (big ? ' big' : '') + '" href="' + esc(url(p.slug)) + '"><span class="im">' + cover(p, big ? 'fetchpriority="high"' : '') + art(p) + '</span><span class="tx">'
      + (p.category ? '<span class="cat">' + esc(p.category) + '</span>' : '') + '<' + (big ? 'h2' : 'h3') + '>' + esc(p.title) + '</' + (big ? 'h2' : 'h3') + '>'
      + (p.excerpt ? '<span class="ex">' + esc(p.excerpt) + '</span>' : '') + '<span class="by"><span class="ava">' + esc(first(p.author)) + '</span><span><b>' + esc(p.author || 'SKD Group') + '</b><span class="mt">' + time(p) + '</span></span></span></span></a>';
  }
  function split(list) { // the main story: the newest post marked as such, or simply the newest
    var top = list.filter(function (p) { return p.featured; })[0] || list[0];
    return { top: top, rest: list.filter(function (p) { return p !== top; }) };
  }
  function related(p, list) {
    var o = list.filter(function (x) { return x.slug !== p.slug; });
    return o.filter(function (x) { return x.category && x.category === p.category; }).concat(o.filter(function (x) { return !x.category || x.category !== p.category; })).slice(0, 3);
  }
  function share(p) {
    var u = SITE + url(p.slug), e = encodeURIComponent;
    return '<div class="bl-share"><span>Share</span>'
      + '<a class="wa" href="https://api.whatsapp.com/send?text=' + e(p.title + '\n' + u) + '" target="_blank" rel="noopener" aria-label="Share on WhatsApp">' + ICON.wa + '</a>'
      + '<a href="https://www.facebook.com/sharer/sharer.php?u=' + e(u) + '" target="_blank" rel="noopener" aria-label="Share on Facebook">' + ICON.fb + '</a>'
      + '<a href="https://www.linkedin.com/sharing/share-offsite/?url=' + e(u) + '" target="_blank" rel="noopener" aria-label="Share on LinkedIn">' + ICON.li + '</a>'
      + '<button type="button" data-copy="' + esc(u) + '" aria-label="Copy link">' + ICON.copy + '</button></div>';
  }
  function article(p, more) {
    var t = toc(p.body), side = t.length > 1, here = url(p.slug), rows = t.map(function (x) { return '<li><a href="' + esc(here) + '#' + x[0] + '" data-part="' + x[0] + '">' + esc(x[1]) + '</a></li>'; }).join('');
    return '<div class="bl-bar" aria-hidden="true"><i></i></div><article><header class="bl-top"><div class="wrap"><div class="lg-crumbs"><a href="index.html">Home</a> / <a href="blog.html">Blog</a></div>'
      + (p.category ? '<a class="cat" href="blog.html?topic=' + encodeURIComponent(p.category) + '">' + esc(p.category) + '</a>' : '') + '<h1>' + esc(p.title) + '</h1>'
      + (p.excerpt ? '<p class="bl-lead">' + esc(p.excerpt) + '</p>' : '')
      + '<div class="bl-meta"><div class="by"><span class="ava">' + esc(first(p.author)) + '</span><span><b>' + esc(p.author || 'SKD Group') + '</b><span class="mt">' + time(p) + '</span></span></div>' + share(p) + '</div></div></header>'
      + (img(p.cover_url) ? '<div class="wrap"><div class="bl-cover">' + cover(p, 'fetchpriority="high"') + art(p) + '</div></div>' : '')
      + '<div class="wrap bl-grid' + (side ? '' : ' one') + '">' + (side ? '<aside class="bl-toc" aria-label="On this page"><p>On this page</p><ol>' + rows + '</ol></aside>' : '')
      + '<div class="bl-doc">' + (side ? '<details class="bl-mtoc"><summary>On this page</summary><ol>' + rows + '</ol></details>' : '') + body(p.body)
      + '<div class="bl-end">' + share(p) + '<a class="link" href="blog.html">All articles</a></div>'
      + '<div class="bl-cta"><div><h2>Have a Question About Land?</h2><p>Ask our team, or see the plots with your own eyes. Site visits are free.</p></div><div class="btn-row"><a class="btn btn-wa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent('Hello SKD Group, I read "' + p.title + '" on your website and have a question.') + '" target="_blank" rel="noopener">Ask on WhatsApp</a><a class="btn btn-ghost" href="contact.html">Book a site visit</a></div></div>'
      + '</div></div></article>'
      + (more && more.length ? '<section class="bl-more"><div class="wrap"><div class="bl-mh"><h2>Read Next</h2><a class="link" href="blog.html">All articles</a></div><div class="bl-list">' + more.map(function (x) { return card(x); }).join('') + '</div></div></section>' : '');
  }
  function head(p) { // for Google and for link previews on WhatsApp, Facebook and LinkedIn
    var t = p.seo_title || p.title, d = p.seo_desc || p.excerpt || plain(p.body).slice(0, 155), u = SITE + url(p.slug), im = img(p.cover_url), i = !im || /^data:/.test(im) ? SITE + '/assets/brand/og-share.jpg' : /^assets\//.test(im) ? SITE + '/' + im : im;
    var ld = [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: d, image: i, datePublished: p.published_at, dateModified: p.updated_at > p.published_at ? p.updated_at : p.published_at, inLanguage: 'en-IN', mainEntityOfPage: u, author: { '@type': /skd/i.test(p.author) ? 'Organization' : 'Person', name: p.author || 'SKD Group' }, publisher: { '@type': 'Organization', name: 'SKD Group', url: SITE + '/', logo: { '@type': 'ImageObject', url: SITE + '/assets/brand/apple-touch-icon.png' } } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE + '/'], ['Blog', SITE + '/blog'], [p.title, u]].map(function (x, n) { return { '@type': 'ListItem', position: n + 1, name: x[0], item: x[1] }; }) }];
    return { title: t + ' · SKD Group', desc: d, html: '<meta name="description" content="' + esc(d) + '"><link rel="canonical" href="' + esc(u) + '"><meta name="robots" content="index, follow, max-image-preview:large">'
      + [['og:type', 'article'], ['og:site_name', 'SKD Group'], ['og:locale', 'en_IN'], ['og:title', t], ['og:description', d], ['og:url', u], ['og:image', i], ['og:image:alt', p.cover_alt || p.title], ['article:published_time', p.published_at || '']].map(function (x) { return '<meta property="' + x[0] + '" content="' + esc(x[1]) + '">'; }).join('')
      + '<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">' + json(ld) + '</script>' };
  }
  var json = function (o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); };

  /* reading posts: only live ones come back, the database rules see to that */
  function api(cfg) {
    var base = (cfg.supabaseUrl || '').replace(/\/$/, '') + '/rest/v1/posts?', H = { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey };
    var get = function (q) { return fetch(base + q, { headers: H }).then(function (r) { if (!r.ok) throw new Error('posts ' + r.status); return r.json(); }); }, live = '&status=eq.published&published_at=lte.' + encodeURIComponent(new Date().toISOString());
    return { list: function (n) { return get('select=' + COLS + live + '&order=published_at.desc&limit=' + (n || 500)); }, one: function (slug) { return get('select=' + COLS + ',seo_title,seo_desc,body&slug=eq.' + encodeURIComponent(slug) + live + '&limit=1').then(function (r) { return r[0] || null; }); } };
  }
  G.SKDBlog = { SITE: SITE, COLS: COLS, esc: esc, img: img, link: link, ytId: ytId, body: body, text: text, plain: plain, toc: toc, minutes: minutes, date: date, slugify: slugify, url: url, card: card, split: split, related: related, article: article, head: head, json: json, api: api };
})(typeof globalThis === 'undefined' ? window : globalThis);
