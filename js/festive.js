/* SKD Group: Christmas touches. Loaded by site.js only between the dates set there, so it comes off by itself.
   Every page: a string of small warm lights under the header, seen at the top of the page.
   Home page: snowfall over the video, one line of greeting, Santa and a lit tree sitting on the plot search box,
   and small groups of snowy firs further down. Pictures are in assets/festive/. */
(function () {
  'use strict';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.querySelector('script[src*="js/festive.js"]'), A = me.getAttribute('src').split('js/festive.js')[0] + 'assets/festive/';
  var header = document.querySelector('.site-header'); if (!header) return;

  // one repeat of the string: a soft curve of wire with six bulbs, in two layers that glow in turn
  var P = [[20, 11.1], [60, 18.8], [100, 22.6], [140, 22.6], [180, 18.8], [220, 11.1]], C = ['#FFD27A', '#F2A33C', '#C8392F'];
  function tile(layer) {
    var s = "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='44' viewBox='0 0 240 44'><defs><filter id='g' x='-200%' y='-200%' width='500%' height='500%'><feGaussianBlur stdDeviation='4'/></filter></defs>";
    if (!layer) s += "<path d='M0 5Q120 41 240 5' fill='none' stroke='#8A6A3A' stroke-opacity='.75' stroke-width='1.3'/>";
    P.forEach(function (p, i) {
      if (i % 2 !== layer) return; var c = C[i % 3], y = p[1];
      s += "<circle cx='" + p[0] + "' cy='" + (y + 8) + "' r='7' fill='" + c + "' opacity='.55' filter='url(#g)'/><rect x='" + (p[0] - 1.6) + "' y='" + (y - 1) + "' width='3.2' height='4' rx='1' fill='#8A6A3A'/><path d='M" + p[0] + ' ' + (y + 2.5) + "c3 1.6 3.6 4 3.4 5.8-.2 2.6-1.8 4.6-3.4 5.7-1.6-1.1-3.2-3.1-3.4-5.7-.2-1.8.4-4.2 3.4-5.8z' fill='" + c + "'/>";
    });
    return 'url("data:image/svg+xml,' + encodeURIComponent(s + '</svg>') + '")';
  }
  var css = document.createElement('style');
  css.textContent = '.xl{position:absolute;left:0;right:0;top:100%;height:44px;pointer-events:none;transition:opacity .4s}.xl i{position:absolute;inset:0;background-repeat:repeat-x;background-position:center 0}' +
    '.xl.up{opacity:0}' + (still ? '' : '.xl i{animation:xl 3.6s ease-in-out infinite}.xl i+i{animation-delay:-1.8s}@keyframes xl{50%{opacity:.62}}') +
    '.xs{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}' +
    '.xg{position:absolute;z-index:2;left:0;right:0;top:0;margin:0;padding:138px 20px 130px;background:linear-gradient(rgba(22,32,40,.5),rgba(22,32,40,.46) 45%,rgba(22,32,40,.2) 75%,rgba(22,32,40,0));text-align:center;color:#fff;pointer-events:none;font:italic 500 31px/1.25 Newsreader,Georgia,serif;letter-spacing:-.01em;text-shadow:0 1px 18px rgba(0,0,0,.45),0 1px 3px rgba(0,0,0,.3)}' +
    '.xg svg{display:block;width:20px;height:20px;margin:0 auto 6px;fill:#FFD27A;filter:drop-shadow(0 0 8px rgba(255,210,122,.8))}@media(max-width:640px){.xg{font-size:25px;padding:128px 16px 120px}.xg b{display:block}}.xg b{font-weight:inherit}' +
    // Santa and the tree: --u is the height of the tree, everything else follows it
    '.xh{--u:270px;position:absolute;z-index:3;right:26px;top:0;width:calc(var(--u)*1.2);height:0;pointer-events:none}.xh>*{position:absolute}' +
    '.xh-t{right:0;bottom:-3px;height:var(--u);width:calc(var(--u)*.62)}.xh-t img{position:absolute;inset:0;width:100%;height:100%}.xh-t svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
    '.xh-m{left:-3%;width:106%;bottom:-11px;height:calc(var(--u)*.105)}.xh-s{left:0;height:calc(var(--u)*.76);top:calc(var(--u)*-.478);width:auto;transform-origin:50% 62%;filter:drop-shadow(0 7px 7px rgba(40,24,12,.24))}' +
    '.xf{position:absolute;left:0;right:0;bottom:-1px;height:0;pointer-events:none;z-index:0}.xf img{position:absolute;width:auto;transform:translateX(-50%)}.xf svg{position:absolute;left:0;bottom:0;width:100%;height:46px}' +
    '.xf-on{position:relative;overflow:hidden}.xf-on>.wrap{position:relative;z-index:1}' +
    (still ? '' : '.xh-s{animation:xsway 5.5s ease-in-out infinite}@keyframes xsway{0%,100%{transform:rotate(-1.3deg)}50%{transform:rotate(1.5deg)}}.xh-t circle{animation:xtw 2.8s ease-in-out infinite}@keyframes xtw{0%,100%{opacity:.95}50%{opacity:.1}}') +
    '@media(max-width:1000px){.xh{--u:176px;right:62px}.home-hero .hero-content{padding-bottom:262px!important}.finder{padding-top:50px!important}}';
  document.head.appendChild(css);

  var L = document.createElement('div'); L.className = 'xl'; L.setAttribute('aria-hidden', 'true');
  [0, 1].forEach(function (n) { var i = document.createElement('i'); i.style.backgroundImage = tile(n); L.appendChild(i); });
  header.appendChild(L);
  var up = function () { L.classList.toggle('up', window.scrollY > 40); };
  window.addEventListener('scroll', up, { passive: true }); up();

  var hero = document.querySelector('.home-hero'); if (!hero) return;
  var g = document.createElement('p'); g.className = 'xg';
  g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.7 7.4 4.6 11.3 12 12-7.4.7-11.3 4.6-12 12-.7-7.4-4.6-11.3-12-12C7.4 11.3 11.3 7.4 12 0z"/></svg>Merry Christmas <b>and a Happy New Year</b>';
  hero.appendChild(g);

  // ---- Santa and the tree on the top edge of the plot search box
  var box = document.querySelector('.finder');
  if (box) {
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    var h = document.createElement('div'); h.className = 'xh'; h.setAttribute('aria-hidden', 'true');
    var lights = [[55, 31.5], [39, 33.5], [33.5, 41.5], [68.5, 41.5], [54, 43.5], [46, 54.5], [33.5, 61], [71, 67], [60, 71], [31.5, 77.5], [68, 76], [46.5, 79.5], [18, 79], [82, 74]];
    h.innerHTML = '<div class="xh-t"><img src="' + A + 'tree.webp" alt=""><svg viewBox="0 0 62 100" preserveAspectRatio="none"><defs><radialGradient id="xgl"><stop offset="0" stop-color="#FFF6DC"/><stop offset=".25" stop-color="#FFD98A" stop-opacity=".85"/><stop offset="1" stop-color="#FFC04D" stop-opacity="0"/></radialGradient></defs><circle cx="31" cy="6.5" r="9" fill="url(#xgl)" style="animation-duration:4.4s;opacity:.6"/>' +
      lights.map(function (p, i) { return '<circle cx="' + (p[0] * 0.62).toFixed(1) + '" cy="' + p[1] + '" r="2.3" fill="url(#xgl)" style="animation-delay:' + (-i * 0.43).toFixed(2) + 's"/>'; }).join('') + '</svg></div>' +
      '<svg class="xh-m" viewBox="0 0 360 30" preserveAspectRatio="none"><defs><linearGradient id="xsn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#EEF3F9"/><stop offset="1" stop-color="#D9E4F0"/></linearGradient></defs><path d="M2 21C16 12 34 13 52 11c26-3 44 2 70 0 30-3 48-9 82-8 36 1 58 0 88 5 26 4 50 4 66 13-2 6-12 4-18 5-10 1-14 5-24 3-9-2-15-4-26-2-12 2-18 3-30 0-10-2-18 0-28 2-12 2-20-2-32-2-10 0-16 3-28 2-10-1-16-4-26-3-12 1-20 4-32 2-10-1-14-4-24-3-14 1-20 4-34 2C44 26 38 23 28 24 18 25 6 27 2 21z" fill="url(#xsn)"/></svg>' +
      '<img class="xh-s" src="' + A + 'santa.webp" alt="">';
    box.appendChild(h);
  }

  // ---- snowy firs standing on the white edge of the next section: [left %, height in px, picture, shown on phones]
  function firs(section, ground, extra, list) {
    if (!section) return; var small = window.innerWidth < 700, k = small ? 0.62 : 1;
    section.classList.add('xf-on'); section.style.paddingBottom = (parseFloat(getComputedStyle(section).paddingBottom) + extra * k) + 'px';
    var f = document.createElement('div'); f.className = 'xf'; f.setAttribute('aria-hidden', 'true');
    f.innerHTML = list.filter(function (t) { return !small || t[3]; }).map(function (t) { return '<img loading="lazy" src="' + A + 'fir-' + t[2] + '.webp" alt="" style="left:' + t[0] + '%;height:' + Math.round(t[1] * k) + 'px;bottom:' + (t[4] || 10) + 'px">'; }).join('') +
      '<svg viewBox="0 0 1440 46" preserveAspectRatio="none"><path d="M0 12C120 2 230 14 360 26c150 13 320 12 500 9 170-3 260-22 380-26 80-3 140 0 200 5v32H0z" fill="' + ground + '"/></svg>';
    section.appendChild(f);
  }
  var own = function (sel) { var e = document.querySelector(sel); return e && e.closest('section'); };
  firs(own('.howto'), '#fff', 70, [[1.5, 190, 1, 0, 14], [6, 140, 2, 1, 16], [10, 100, 1, 1, 14], [90.5, 110, 2, 1, 16], [94.5, 160, 1, 1, 16], [98.5, 205, 2, 0, 14]]);
  firs(document.getElementById('visit'), getComputedStyle(document.querySelector('.site-footer')).backgroundColor, 120, [[1, 200, 2, 1, 14], [5.5, 150, 1, 0, 14], [9.5, 178, 2, 0, 14], [14, 118, 1, 1, 10], [18.5, 142, 2, 0, 8], [23.5, 92, 1, 1, 4], [30, 112, 2, 0, 2], [70.5, 108, 1, 1, 4], [76, 88, 2, 1, 8], [81, 140, 1, 0, 12], [86, 112, 2, 1, 16], [90.5, 176, 1, 0, 16], [95, 146, 2, 1, 16], [99, 206, 1, 1, 14]]);

  // ---- snowfall: soft flakes at many distances. Near ones are bigger, blurrier and fall faster
  if (still) return;
  var dot = document.createElement('canvas'); dot.width = dot.height = 64;
  var dx = dot.getContext('2d'), gr = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = gr; dx.fillRect(0, 0, 64, 64);
  var c = document.createElement('canvas'), x = c.getContext('2d'), W, H, F = [], on = false, last = 0;
  c.className = 'xs'; c.setAttribute('aria-hidden', 'true'); hero.appendChild(c);
  function size() {
    var d = Math.min(1.5, window.devicePixelRatio || 1); W = hero.clientWidth; H = hero.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    var n = Math.round(Math.min(460, Math.max(170, W * H / 3000)));
    while (F.length < n) { var z = Math.pow(Math.random(), 2.6); F.push({ x: Math.random(), y: Math.random(), z: z, r: 1.9 + z * 7, a: 0.95 - z * 0.5, s: Math.random() * 6.3, w: 0.6 + Math.random() * 0.8 }); }
    F.length = n;
  }
  function draw(t) {
    if (!on) return; var dt = Math.min(50, t - last) / 1000, wind = Math.sin(t / 9000) * 14 + 8; last = t; x.clearRect(0, 0, W, H);
    F.forEach(function (f) {
      f.y += (26 + f.z * 78) * f.w * dt / H; f.x += wind * (0.4 + f.z) * dt / W;
      if (f.y > 1.02) { f.y = -0.03; f.x = Math.random(); } if (f.x > 1.02) f.x = -0.02; else if (f.x < -0.02) f.x = 1.02;
      x.globalAlpha = f.a; x.drawImage(dot, f.x * W + Math.sin(t / 1700 * f.w + f.s) * (5 + f.z * 12) - f.r, f.y * H - f.r, f.r * 2, f.r * 2);
    });
    requestAnimationFrame(draw);
  }
  size(); window.addEventListener('resize', size);
  new IntersectionObserver(function (e) { var v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(draw); } else on = v; }).observe(hero);
})();
