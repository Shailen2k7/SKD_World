/* SKD Group CRM: Blog section (write, publish, schedule, edit). Loaded by admin.js, which passes in the shared helpers.
   A post is kept as plain blocks (see blog-core.js), so whatever is pasted here arrives clean on the website. */
const B = window.SKDBlog, COLS = B.COLS + ',status', KEY = 'skd-blog-demo', BACK = 'skd-crm-blog-unsaved';
const FIELDS = ['slug', 'title', 'excerpt', 'category', 'author', 'cover_url', 'cover_alt', 'cover_art', 'body', 'minutes', 'status', 'published_at', 'featured', 'seo_title', 'seo_desc'];
const TOPICS = ['Yamuna Expressway', 'Dholera', 'Buying Guide', 'Market News', 'SKD Updates'];

/* ---------- photos: JPG works in every link preview ---------- */
async function jpeg(file, max, q) {
  const bmp = await createImageBitmap(file), s = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(bmp, 0, 0, w, h); bmp.close();
  return { w, h, blob: await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('This photo could not be read.'))), 'image/jpeg', q)) };
}
export function liveBlog(sb) {
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async list() { const r = await sb.from('posts').select(COLS).order('updated_at', { ascending: false }).limit(1000); if (r.error && /PGRST205|42P01/.test(r.error.code)) return null; return ok(r); }, // null: blog.sql has not been run yet
    async get(id) { return ok(await sb.from('posts').select(COLS + ',body,seo_title,seo_desc').eq('id', id).single()); },
    async save(id, row, stamp) {
      const r = id ? await sb.from('posts').update(row).eq('id', id).eq('updated_at', stamp).select(COLS) : await sb.from('posts').insert(row).select(COLS);
      if (r.error) throw r.error.code === '23505' ? new Error('Another post already uses this web address. Change it and save again.') : r.error;
      if (!r.data.length) throw new Error('Someone else changed this post, or you are signed out. Copy your text, then reload.');
      return r.data[0];
    },
    async del(id) { if (!ok(await sb.from('posts').delete().eq('id', id).select('id')).length) throw new Error('Nothing was deleted. Please sign in again.'); },
    async upload(file) {
      const p = await jpeg(file, 1600, 0.82), d = new Date(), path = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.jpg`;
      ok(await sb.storage.from('blog-photos').upload(path, p.blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
      return { url: sb.storage.from('blog-photos').getPublicUrl(path).data.publicUrl, w: p.w, h: p.h };
    },
  };
}
export function demoBlog() {
  const t = (s) => [{ t: s }], p = (s) => ({ k: 'p', c: t(s) }), h = (s) => ({ k: 'h2', c: t(s) }), ago = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const seed = () => [
    ['Papers to Check Before You Buy a YEIDA Plot', 'A simple list to go through with the seller before you pay anything.', 'Buying Guide', 'Er. Pawan Mishra', 'assets/people/stock/site-visit.jpg', 2, 'published', [p('This is a sample article. It shows how a real one will look on your website, with headings, lists, a photo and a tip box.'), h('Start with the Title'), p('Ask for the allotment letter, the lease deed and the transfer papers. The names on all of them should match the person selling to you.'), { k: 'ul', items: [t('Allotment letter'), t('Lease deed and possession letter'), t('Receipts for all payments and dues')] }, { k: 'note', c: [{ t: 'Good to know: ', b: 1 }, { t: 'you can ask the authority directly whether any dues are pending on a plot.' }] }, h('See the Land Yourself'), p('Visit the plot in daylight. Check the road, the plot number and what is being built next to it.'), { k: 'img', src: 'assets/img/expressway-towers.jpg', alt: 'Towers beside the expressway', cap: 'The corridor beside the Yamuna Expressway', w: 1600, h: 900 }, h('Write Everything Down'), p('Price, transfer charges, registry cost and fees should be on paper before you pay a token amount.'), { k: 'quote', c: t('A plot you have checked is worth more than a plot you were told about.') }]],
    ['What Jewar Airport Means for Plots Nearby', 'How a new airport changes roads, jobs and the way people look at land.', 'Yamuna Expressway', 'SKD Group', 'assets/img/jewar-airport.jpg', 6, 'published', [p('This is a sample article. Replace it with your own.'), h('Roads Come First'), p('Sample text.'), h('Then Jobs'), p('Sample text.')]],
    ['Dholera in Simple Words', 'Where it is, what is planned and what to look at when you visit.', 'Dholera', 'SKD Group', 'assets/img/dholera-fab-airport.jpg', 11, 'published', [p('This is a sample article. Replace it with your own.')]],
    ['Freehold or Leasehold: What Is the Difference?', 'Two words every buyer hears, explained without the jargon.', 'Buying Guide', 'SKD Group', 'assets/img/golden-hour.jpg', 15, 'published', [p('This is a sample article. Replace it with your own.')]],
    ['A Site Visit, Step by Step', '', 'SKD Updates', 'SKD Group', '', 0, 'draft', [p('This is a sample draft. Visitors cannot see it.')]],
  ].map(([title, excerpt, category, author, cover_url, d, status, body], i) => ({ id: 'post-' + i, slug: B.slugify(title), title, excerpt, category, author, cover_url, cover_alt: '', cover_art: /img\/(jewar|dholera|golden)/.test(cover_url), body, minutes: B.minutes(body), status, published_at: status === 'draft' ? null : ago(d), updated_at: ago(d), featured: !i, seo_title: '', seo_desc: '' }));
  const all = () => { let r; try { r = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* start fresh */ } if (!r) put(r = seed()); return r; };
  const put = (r) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { throw new Error('This browser is out of storage space.'); } };
  const lite = ({ body, ...x }) => x;
  return {
    async list() { return all().map(lite).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)); },
    async get(id) { return all().find((p2) => p2.id === id); },
    async save(id, row) {
      const r = all(); if (r.some((x) => x.id !== id && x.slug === row.slug)) throw new Error('Another post already uses this web address. Change it and save again.');
      const n = { ...(r.find((x) => x.id === id) || { id: 'post-' + Math.random().toString(36).slice(2) }), ...row, updated_at: new Date().toISOString() };
      put(r.filter((x) => x.id !== id).concat(n)); return lite(n);
    },
    async del(id) { put(all().filter((x) => x.id !== id)); },
    async upload(file) { const p2 = await jpeg(file, 1100, 0.75); return { w: p2.w, h: p2.h, url: await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(p2.blob); }) }; },
  };
}

/* ---------- blocks to editable HTML, and back ---------- */
const esc = B.esc;
const runHtml = (c) => (c || []).map((r) => { let h = esc(r.t).replace(/\n/g, '<br>'); if (r.i) h = `<i>${h}</i>`; if (r.b) h = `<b>${h}</b>`; return r.u ? `<a href="${esc(r.u)}">${h}</a>` : h; }).join('') || '<br>';
const TAG = { p: 'p', h2: 'h2', h3: 'h3', quote: 'blockquote', note: 'address' };
const figBtns = '<div class="fb"><button type="button" data-fig="up" aria-label="Move up">↑</button><button type="button" data-fig="down" aria-label="Move down">↓</button><button type="button" data-fig="del" aria-label="Remove">✕</button></div>';
const figHtml = (x) => (x.k === 'img'
  ? `<figure contenteditable="false" data-k="img" data-src="${esc(x.src)}" data-w="${+x.w || ''}" data-h="${+x.h || ''}"><img src="${esc(B.img(x.src))}" alt="">${figBtns}<input data-f="cap" maxlength="250" value="${esc(x.cap)}" placeholder="Caption under the photo (optional)" aria-label="Caption"><input data-f="alt" maxlength="250" value="${esc(x.alt)}" placeholder="What the photo shows, for Google and blind visitors" aria-label="Photo description"></figure>`
  : `<figure contenteditable="false" data-k="video" data-id="${esc(x.id)}"><img src="https://i.ytimg.com/vi/${esc(x.id)}/hqdefault.jpg" alt="YouTube video">${figBtns}<input data-f="cap" maxlength="250" value="${esc(x.cap)}" placeholder="Caption under the video (optional)" aria-label="Caption"></figure>`);
const toHtml = (blocks) => (blocks || []).map((x) => (TAG[x.k] ? `<${TAG[x.k]}>${runHtml(x.c)}</${TAG[x.k]}>` : x.k === 'ul' || x.k === 'ol' ? `<${x.k}>${(x.items || []).map((c) => `<li>${runHtml(c)}</li>`).join('')}</${x.k}>` : x.k === 'hr' ? '<hr>' : x.k === 'img' || x.k === 'video' ? figHtml(x) : '')).join('');

const BLOCK = /^(P|DIV|H[1-6]|UL|OL|LI|BLOCKQUOTE|ADDRESS|ASIDE|FIGURE|HR|TABLE|THEAD|TBODY|TR|TD|TH|SECTION|ARTICLE|HEADER|FOOTER|MAIN|PRE|DL|DT|DD|CENTER)$/;
function toBlocks(root) {
  const out = []; let cur = null, lost = 0;
  const flush = () => { if (cur) { const c = tidy(cur.c); if (c.length) out.push({ k: cur.k, c }); } cur = null; };
  const style = (n, s) => { // bold and italic, also when written as a style (Google Docs, Word)
    const v = { ...s }, st = n.style || {}, fw = st.fontWeight;
    if (/^(B|STRONG)$/.test(n.tagName)) v.b = 1; if (/^(I|EM)$/.test(n.tagName)) v.i = 1;
    if (fw) { if (fw === 'bold' || +fw >= 600) v.b = 1; else delete v.b; } if (st.fontStyle === 'italic') v.i = 1; else if (st.fontStyle === 'normal') delete v.i;
    if (n.tagName === 'A') { const u = B.link(n.getAttribute('href')); if (u) v.u = u; } return v;
  };
  const inline = (n, s, c) => {
    if (n.nodeType === 3) { if (n.data) c.push({ t: n.data.replace(/[\s\u00a0]+/g, ' ').replace(/[\u200b\ufeff]/g, ''), ...s }); return; }
    if (n.nodeType !== 1 || /^(STYLE|SCRIPT|META|TITLE|LINK|NOSCRIPT|TEMPLATE)$/.test(n.tagName)) return;
    if (n.tagName === 'BR') { c.push({ t: '\n' }); return; } if (n.tagName === 'IMG') { lost++; return; }
    const v = style(n, s); n.childNodes.forEach((x) => inline(x, v, c));
  };
  const items = (list, into) => { [...list.children].forEach((li) => { if (/^(UL|OL)$/.test(li.tagName)) return items(li, into); const c = []; li.childNodes.forEach((x) => { if (!/^(UL|OL)$/.test(x.tagName || '')) inline(x, {}, c); }); const t = tidy(c); if (t.length) into.push(t); li.querySelectorAll(':scope>ul,:scope>ol').forEach((x) => items(x, into)); }); };
  const walk = (node, kind, s) => {
    node.childNodes.forEach((n) => {
      const tag = n.nodeType === 1 ? n.tagName : '';
      if (tag === 'BR' && !kind) { flush(); return; }
      if (tag === 'FIGURE' && n.dataset.k) { flush(); const f = (k) => (n.querySelector(`[data-f=${k}]`) || {}).value?.trim() || ''; if (n.dataset.k === 'video') out.push({ k: 'video', id: n.dataset.id, cap: f('cap') }); else if (n.dataset.src) out.push({ k: 'img', src: n.dataset.src, alt: f('alt'), cap: f('cap'), w: +n.dataset.w || 0, h: +n.dataset.h || 0 }); return; }
      if (tag === 'HR') { flush(); out.push({ k: 'hr' }); return; }
      if (tag === 'UL' || tag === 'OL') { flush(); const it = []; items(n, it); if (it.length) out.push({ k: tag.toLowerCase(), items: it }); return; }
      if (tag === 'TR') { flush(); const c = []; [...n.children].forEach((d, i) => { if (i) c.push({ t: ' · ' }); inline(d, {}, c); }); cur = { k: 'p', c }; flush(); return; }
      if (BLOCK.test(tag)) { flush(); const k = /^H[12]$/.test(tag) ? 'h2' : /^H[3-6]$/.test(tag) ? 'h3' : tag === 'BLOCKQUOTE' ? 'quote' : tag === 'ADDRESS' ? 'note' : kind; walk(n, k, s); flush(); return; }
      if (tag && n.querySelector('p,div,h1,h2,h3,h4,ul,ol,table,blockquote,figure')) { walk(n, kind, s); return; } // Google Docs wraps everything in one <b>
      cur = cur || { k: kind || 'p', c: [] }; inline(n, s || {}, cur.c);
    });
  };
  walk(root, '', {}); flush();
  out.forEach((x) => { if (x.k === 'h2' || x.k === 'h3') x.c = [{ t: B.text(x.c).replace(/\n/g, ' ') }]; });
  return { blocks: out, lost };
}
function tidy(c) {
  const o = [];
  c.forEach((r) => { if (!r.t) return; const l = o[o.length - 1]; if (l && l.b === r.b && l.i === r.i && l.u === r.u) l.t += r.t; else o.push({ ...r }); });
  let end = ''; o.forEach((r) => { r.t = r.t.replace(/ *\n */g, '\n').replace(/ {2,}/g, ' '); if (/[ \n]$/.test(end) || !end) r.t = r.t.replace(/^ +/, ''); if (r.t) end = r.t; });
  while (o.length && !(o[0].t = o[0].t.replace(/^\s+/, ''))) o.shift(); while (o.length && !(o[o.length - 1].t = o[o.length - 1].t.replace(/\s+$/, ''))) o.pop();
  return o.filter((r) => r.t);
}

/* ---------- the section ---------- */
export function initBlog(H) {
  const { $, $$, ic, toast, fail, ask, menu, form, tabs, empty, when, day, iso, go, phone } = H, ed = $('bg-body'), E = $('bg-form').elements;
  let POSTS = [], ready = false, loaded = false, tab = '', cur = null, base = '', autoSlug = true, uploading = 0, range = null, timer = 0;
  const owner = () => H.role() === 'owner', now = () => new Date().toISOString();
  const state = (p) => (p.status === 'draft' ? 'draft' : p.published_at > now() ? 'planned' : 'live'), NAME = { draft: 'Draft', planned: 'Scheduled', live: 'Published' };
  const chip = (p) => `<span class="chip bs-${state(p)}">${NAME[state(p)]}</span>`;
  const byId = (id) => POSTS.find((p) => p.id === id);
  const thumb = (p) => (B.img(p.cover_url) ? `<img class="ph bg-ph" src="${esc(p.cover_url)}" alt="" loading="lazy">` : `<span class="ph bg-ph dh">${ic('note')}</span>`);
  const dateOf = (p) => (state(p) === 'draft' ? 'Edited ' + day(iso(new Date(p.updated_at))).replace(/^[TY]/, (s) => s.toLowerCase()) : state(p) === 'planned' ? when(p.published_at) : day(iso(new Date(p.published_at))));

  async function load() {
    try { const r = await H.api().list(); ready = !!r; POSTS = r || []; loaded = true; } catch (e) { fail('Could not load the blog.')(e); return; }
    $('bg-setup').hidden = ready; draw();
  }
  function draw() {
    const t = $('bg-q').value.trim().toLowerCase(), c = $('bg-cat'), cats = [...new Set(POSTS.map((p) => p.category).filter(Boolean))].sort(), v = c.value;
    c.innerHTML = '<option value="">All topics</option>' + cats.map((x) => `<option>${esc(x)}</option>`).join(''); c.value = cats.includes(v) ? v : '';
    $('bg-cats').innerHTML = [...new Set([...cats, ...TOPICS])].map((x) => `<option>${esc(x)}</option>`).join(''); $('bg-authors').innerHTML = [...new Set(['SKD Group', 'Er. Pawan Mishra', ...POSTS.map((p) => p.author)])].map((x) => `<option>${esc(x)}</option>`).join('');
    const m = POSTS.filter((p) => (!c.value || p.category === c.value) && (!t || [p.title, p.excerpt, p.category, p.author].join(' ').toLowerCase().includes(t))), rows = m.filter((p) => !tab || state(p) === tab);
    rows.sort((a, b) => ((b.published_at || b.updated_at) > (a.published_at || a.updated_at) ? 1 : -1));
    tabs($('bg-tabs'), [['', 'All'], ['live', 'Published'], ['planned', 'Scheduled'], ['draft', 'Drafts']].map(([k, l]) => [k, l, m.filter((p) => !k || state(p) === k).length]), tab, (k) => { tab = k; draw(); });
    const dots = (p) => `<button type="button" class="ib" data-bmenu="${esc(p.id)}" aria-label="More for ${esc(p.title)}">${ic('dots')}</button>`, star = (p) => (p.featured ? '<span class="chip bs-top">Main story</span>' : '');
    $('bg-rows').innerHTML = !rows.length ? `<div class="card">${POSTS.length ? empty('search', 'No posts match', 'Try another tab or clear the search.') : empty('note', 'No posts yet', 'Write your first post. It stays a draft until you publish it.', ready ? '<button type="button" class="b pri sm" data-bnew>New post</button>' : '')}</div>`
      : phone.matches ? `<div class="card">${rows.map((p) => `<div class="li">${thumb(p)}<div class="t"><button type="button" class="tl" data-post="${esc(p.id)}"><b>${esc(p.title)}</b><span class="sub">${esc([p.category, dateOf(p)].filter(Boolean).join(' · '))}</span></button><div class="m">${chip(p)}${star(p)}</div></div>${dots(p)}</div>`).join('')}</div>`
      : `<div class="card tw"><table class="bg-t"><thead><tr><th>Post</th><th class="hx">Topic</th><th>Status</th><th>Date</th><th class="hx">Reading time</th><th></th></tr></thead><tbody>${rows.map((p) => `<tr data-r data-post="${esc(p.id)}"><td><div class="ent">${thumb(p)}<div><button type="button" class="tl" data-post="${esc(p.id)}"><b>${esc(p.title)}</b></button><span class="sub">${esc(p.author)}</span></div></div></td><td class="hx">${esc(p.category) || '<span class="sub">None</span>'}</td><td><span class="bg-ch">${chip(p)}${star(p)}</span></td><td class="num">${esc(dateOf(p))}</td><td class="hx num">${+p.minutes || 1} min</td><td><div class="acts">${dots(p)}</div></td></tr>`).join('')}</tbody></table></div>`;
  }
  const items = (p) => { const s = state(p), can = owner() || s === 'draft'; return [can && ['edit', 'Edit', () => open(p.id)], s === 'live' && ['ext', 'See on website', B.url(p.slug)], s !== 'draft' && ['copy', 'Copy link', () => H.copy(B.SITE + B.url(p.slug))], ['dup', 'Make a copy', () => copy(p)],
    owner() && s !== 'draft' && ['check', p.featured ? 'Stop showing as main story' : 'Show as main story', () => quick(p, { featured: !p.featured }, p.featured ? 'No longer the main story' : 'This is now the main story')], owner() && s !== 'draft' && ['eye', 'Take off the website', () => takeOff(p)], owner() && null, owner() && ['del', 'Delete post', () => del(p), 'red']]; };
  async function quick(p, x, msg) {
    if (cur && cur.id === p.id && changed()) return toast('Save your changes to this post first.', true);
    try {
      if (x.featured) for (const o of POSTS.filter((y) => y.featured && y.id !== p.id && y.status === 'published')) await H.api().save(o.id, { featured: false }, o.updated_at); // one main story at a time
      const n = await H.api().save(p.id, x, p.updated_at); if (cur && cur.id === p.id) { Object.assign(cur, n); fill(cur); } toast(msg);
    } catch (e) { fail('Could not save.')(e); }
    await load();
  }
  async function takeOff(p) { if (await ask('Take this post off the website?', 'It becomes a draft again. Links people already have will stop working until you publish it again.', 'Take it off')) quick(p, { status: 'draft', featured: false }, 'Moved to drafts'); }
  async function del(p) {
    if (!await ask(`Delete "${p.title}"?`, 'The text is deleted for good and this cannot be undone. To keep it, take it off the website instead.', 'Delete post', true)) return;
    try { await H.api().del(p.id); toast('Post deleted'); if (cur && cur.id === p.id) close(true); } catch (e) { fail('Could not delete.')(e); } load();
  }
  const freeSlug = (s, id) => { let n = s, i = 2; while (POSTS.some((p) => p.id !== id && p.slug === n)) n = s + '-' + i++; return n; };
  async function copy(p) { if (!await safe()) return; try { const f = await H.api().get(p.id); edit({ ...f, id: '', title: f.title.slice(0, 150) + ' (copy)', slug: '', status: 'draft', published_at: null, featured: false }); mark(); } catch (e) { fail('Could not open the post.')(e); } }

  /* ---------- editor ---------- */
  const blank = () => ({ id: '', slug: '', title: '', excerpt: '', category: '', author: 'SKD Group', cover_url: '', cover_alt: '', cover_art: false, body: [], status: 'draft', published_at: null, featured: false, seo_title: '', seo_desc: '' });
  async function open(id) {
    if (cur && cur.id === id) { show(true); return; }
    const p = byId(id); if (p && !owner() && state(p) !== 'draft') { toast('Only the main admin can change a post that is on the website.', true); return; }
    if (!await safe()) return;
    try { edit(await H.api().get(id)); } catch (e) { fail('Could not open the post.')(e); }
  }
  async function create() { if (!ready) return toast('Run blog.sql in Supabase first. See the note at the top.', true); if (cur && !cur.id) { show(true); return; } if (await safe()) { edit(blank()); E.title.focus(); } }
  const local = (ts) => { if (!ts) return ''; const d = new Date(ts); return `${iso(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  function fill(p) { E.published_at.value = local(p.published_at); E.featured.checked = p.featured; E.cover_art.checked = !!p.cover_art; bar(); }
  function edit(p) {
    cur = p; ['title', 'excerpt', 'category', 'author', 'slug', 'seo_title', 'seo_desc', 'cover_url', 'cover_alt'].forEach((k) => { E[k].value = p[k] || ''; });
    ed.innerHTML = toHtml(p.body) || '<p><br></p>'; tail(); autoSlug = !p.slug || (p.status === 'draft' && p.slug.replace(/-\d+$/, '') === B.slugify(p.title)); fill(p); coverUi(); sync(); base = JSON.stringify(collect()); $('bg-side').scrollTop = 0; range = null; hist = []; at = -1; record(); show(true); bar(); grow(); scrollTo(0, 0);
  }
  function show(on) { $('bg-list').hidden = on; $('bg-ed').hidden = !on; if (on) grow(); }
  function collect() {
    const v = (k) => E[k].value.trim(), body = toBlocks(ed).blocks, d = E.published_at.value;
    return { slug: v('slug'), title: v('title').replace(/\s+/g, ' '), excerpt: v('excerpt').replace(/\s+/g, ' '), category: v('category'), author: v('author') || 'SKD Group', cover_url: v('cover_url'), cover_alt: v('cover_alt'), cover_art: E.cover_art.checked, body, minutes: B.minutes(body), featured: E.featured.checked, seo_title: v('seo_title'), seo_desc: v('seo_desc'), published_at: d ? (cur && d === local(cur.published_at) ? cur.published_at : new Date(d).toISOString()) : null };
  }
  const changed = () => !!cur && JSON.stringify(collect()) !== base;
  const forget = () => { clearTimeout(timer); try { localStorage.removeItem(BACK); } catch (e) { /* private window */ } };
  function mark() { base = ''; bar(); keep(); }
  function keep() { clearTimeout(timer); timer = setTimeout(() => { if (cur && changed()) try { localStorage.setItem(BACK, JSON.stringify({ at: now(), post: { ...cur, ...collect() } })); } catch (e) { /* no space: saving still works */ } }, 1200); }
  async function safe() { return !changed() || (await ask('Leave without saving?', 'The changes you made to this post will be lost.', 'Leave without saving', true) && (forget(), true)); }
  async function close(sure) { if (!sure && !await safe()) return; cur = null; forget(); show(false); draw(); }

  function bar() {
    if (!cur) return; const s = state(cur), d = E.published_at.value, later = d && new Date(d) > new Date(), dirty = changed(), pub = $('bg-pub'), sv = $('bg-save');
    $('bg-state').innerHTML = chip(cur) + `<span class="sub">${uploading ? 'Uploading photo…' : dirty ? 'Not saved yet' : cur.id ? 'Saved' : ''}</span>`;
    sv.hidden = s !== 'draft'; sv.className = 'b ' + (owner() ? 'sec' : 'pri'); pub.hidden = !owner(); pub.textContent = s === 'draft' ? (later ? 'Schedule' : 'Publish') : 'Update'; pub.disabled = !!uploading || (s !== 'draft' && !dirty); sv.disabled = !!uploading || !dirty;
    $('bg-more').hidden = !cur.id; $('bg-top-w').hidden = $('bg-when').hidden = !owner(); $('bg-when-t').textContent = s === 'draft' ? 'Publish on' : s === 'planned' ? 'Goes live on' : 'Published on'; $('bg-when-h').hidden = s !== 'draft';
    $('bg-slug-h').textContent = s === 'live' ? 'If you change this, links people already have will stop working.' : 'skdgroup.net/blog/' + (E.slug.value || '…');
  }
  function sync() { // things that follow the text
    if (autoSlug) E.slug.value = B.slugify(E.title.value) ? freeSlug(B.slugify(E.title.value), cur.id) : '';
    const c = collect(), w = B.plain(c.body), n = w ? w.split(' ').length : 0;
    $('bg-count').textContent = `${n} word${n === 1 ? '' : 's'} · ${c.minutes} min read`; ed.classList.toggle('mt0', !c.body.length);
    $('bg-ex-n').textContent = `${c.excerpt.length} of 160`; $('bg-ex-n').classList.toggle('late', c.excerpt.length > 160);
    $('bg-g').innerHTML = `<span>skdgroup.net › blog › ${esc(c.slug || '…')}</span><b>${esc(H.cut(c.seo_title || c.title || 'Title of your post', 60))}</b><p>${esc(H.cut(c.seo_desc || c.excerpt || w || 'The summary shows here.', 155))}</p>`;
  }
  const touched = () => { sync(); bar(); keep(); clearTimeout(histTimer); histTimer = setTimeout(record, 350); };
  function grow() { const t = E.title; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  function tail() { if (!ed.firstChild) ed.innerHTML = '<p><br></p>'; const l = ed.lastElementChild; if (l && /^(FIGURE|HR)$/.test(l.tagName)) ed.insertAdjacentHTML('beforeend', '<p><br></p>'); }

  async function save(status) {
    if (uploading) return toast('Wait for the photo to finish uploading.', true);
    const row = collect(), first = cur.status === 'draft' && status === 'published';
    if (!row.title) { toast('Write a title first.', true); E.title.focus(); return; }
    if (!row.slug) row.slug = E.slug.value = freeSlug('post-' + iso(new Date()), cur.id);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug)) { toast('The web address can only have small English letters, numbers and dashes.', true); E.slug.focus(); return; }
    if (status === 'published') {
      if (!row.body.length) { toast('Write something in the post first.', true); ed.focus(); return; }
      if (!row.excerpt) { const t = B.plain(row.body.filter((x) => x.k === 'p')) || B.plain(row.body); row.excerpt = E.excerpt.value = H.cut(t, 155); }
      if (!row.published_at) row.published_at = now();
      const later = row.published_at > now();
      if (first && !await ask(later ? 'Schedule this post?' : 'Publish this post?', later ? `It shows on the website by itself on ${when(row.published_at)}.` : 'Everyone will be able to read it on your website straight away.' + (row.cover_url ? '' : ' It has no cover photo yet. You can add one later.'), later ? 'Schedule' : 'Publish now')) return;
    }
    if (!owner()) row.featured = false;
    row.status = status; const full = Object.fromEntries(FIELDS.map((k) => [k, row[k]])), b = status === 'published' ? $('bg-pub') : $('bg-save'), was = b.textContent, me = cur;
    b.disabled = true; b.textContent = 'Saving…';
    try {
      const n = await H.api().save(cur.id, full, cur.updated_at); if (cur !== me) return;
      if (row.featured && status === 'published') for (const o of POSTS.filter((x) => x.featured && x.id !== n.id && x.status === 'published')) await H.api().save(o.id, { featured: false }, o.updated_at).catch(console.error);
      Object.assign(cur, full, n); E.published_at.value = local(cur.published_at); if (status === 'published') autoSlug = false;
      const same = collect(); base = JSON.stringify(Object.fromEntries(Object.keys(same).map((k) => [k, k === 'published_at' ? cur.published_at : full[k]]))); if (!changed()) forget();
      toast(status === 'draft' ? 'Draft saved' : state(cur) === 'planned' ? 'Scheduled for ' + when(cur.published_at) : first ? 'Published. It is live on the website' : 'Updated on the website');
    } catch (e) { fail('Could not save.')(e); }
    b.textContent = was; await load(); bar();
  }

  /* ---------- toolbar ---------- */
  const inEd = () => { const s = getSelection(); return s.rangeCount && ed.contains(s.anchorNode) ? s.getRangeAt(0) : null; };
  const topOf = (n) => { while (n && n.parentNode !== ed) n = n.parentNode; return n && n.nodeType === 1 ? n : null; };
  const here = () => { const r = inEd() || range; return r ? topOf(r.startContainer) || ed.children[Math.min(r.startOffset, ed.children.length - 1)] : null; };
  function back() { ed.focus(); if (range && ed.contains(range.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } else { const r = document.createRange(); r.selectNodeContents(ed.lastElementChild || ed); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }
  const cmd = (c, v) => document.execCommand(c, false, v);
  /* undo and redo: whole-text snapshots, so photos, lists and pasted text can be undone too */
  let hist = [], at = -1, histTimer = 0;
  const path = (n) => { const p = []; while (n && n !== ed) { p.unshift([...n.parentNode.childNodes].indexOf(n)); n = n.parentNode; } return p; };
  const snap = () => { ed.querySelectorAll('figure input').forEach((x) => x.setAttribute('value', x.value)); const r = inEd() || range; return { html: ed.innerHTML, p: r && ed.contains(r.startContainer) ? path(r.startContainer) : null, o: r ? r.startOffset : 0 }; };
  function record() { clearTimeout(histTimer); if (uploading) return; const n = snap(); if (at >= 0 && hist[at].html === n.html) { hist[at] = n; return; } hist = hist.slice(Math.max(0, at - 98), at + 1); hist.push(n); at = hist.length - 1; }
  function step(d) {
    if (uploading) return; record(); if (!hist[at + d]) return; at += d; const h = hist[at]; ed.innerHTML = h.html; range = null;
    if (h.p) { let n = ed; for (const i of h.p) n = n && n.childNodes[i]; if (n) { const r = document.createRange(); r.setStart(n, Math.min(h.o, n.nodeType === 3 ? n.length : n.childNodes.length)); r.collapse(true); range = r; } }
    back(); touched(); lit();
  }
  /* the blocks under the selection: whole blocks, or only the chosen lines of a list */
  function chosen() {
    const r = inEd() || range; if (!r) return []; const hit = (n) => r.intersectsNode(n) && (r.collapsed || r.toString() === '' || !(r.endOffset === 0 && n.contains(r.endContainer) && !n.contains(r.startContainer)));
    let a = [...ed.children].filter(hit); if (r.collapsed) a = [here()].filter(Boolean); return a.filter((n) => !/^(FIGURE|HR)$/.test(n.tagName));
  }
  const isList = (n) => !!n && /^(UL|OL)$/.test(n.tagName);
  function change(fn) {
    record(); const r = inEd() || range, k = r && [r.startContainer, r.startOffset, r.endContainer, r.endOffset], made = fn(r) || []; if (!made.length) return;
    const n = document.createRange(), good = (x) => x && x !== ed && ed.contains(x); // the letters moved along, so the cursor can go back to the same place
    if (k && good(k[0]) && good(k[2])) { n.setStart(k[0], Math.min(k[1], (k[0].length ?? k[0].childNodes.length))); n.setEnd(k[2], Math.min(k[3], (k[2].length ?? k[2].childNodes.length))); } else { n.selectNodeContents(made[made.length - 1]); n.collapse(false); }
    range = n; back(); record();
  }
  const make = (tag, from) => { const n = document.createElement(tag); n.append(...from.childNodes); if (!n.firstChild) n.append(document.createElement('br')); return n; };
  function unlist(list, r, tag) { // turn the chosen lines of a list into normal blocks
    const li = [...list.children], on = li.filter((x) => r.intersectsNode(x)), pick = on.length ? on : li.slice(-1), i = li.indexOf(pick[0]), j = li.indexOf(pick[pick.length - 1]), made = pick.map((x) => make(tag, x)), rest = li.slice(j + 1);
    list.after(...made); if (rest.length) { const l = document.createElement(list.tagName); l.append(...rest); made[made.length - 1].after(l); } li.slice(i, j + 1).forEach((x) => x.remove()); if (!list.children.length) list.remove(); return made;
  }
  function setBlock(tag) {
    change((r) => { const b = chosen(), off = b.length && b.every((n) => n.tagName.toLowerCase() === tag), to = off ? 'p' : tag; return b.flatMap((n) => { if (isList(n)) return unlist(n, r, to); const m = make(to, n); if (/^h/.test(to)) m.querySelectorAll('b,strong').forEach((x) => x.replaceWith(...x.childNodes)); n.replaceWith(m); return [m]; }); });
  }
  function setList(tag) {
    change((r) => {
      const b = chosen(), T = tag.toUpperCase(); if (!b.length) return []; if (b.every((n) => n.tagName === T)) return b.flatMap((n) => unlist(n, r, 'p'));
      const list = document.createElement(tag); b[0].before(list); b.forEach((n) => { if (isList(n)) list.append(...n.children); else list.append(make('li', n)); n.remove(); });
      const p = list.previousElementSibling, q = list.nextElementSibling; if (p && p.tagName === T) { list.prepend(...p.children); p.remove(); } if (q && q.tagName === T) { list.append(...q.children); q.remove(); } return [list];
    });
  }
  function insert(html) { record(); const at = here(), t = document.createElement('div'); t.innerHTML = html; const n = t.firstElementChild; if (at && !at.textContent.trim() && at.tagName === 'P' && !at.querySelector('img')) at.replaceWith(n); else if (at) at.after(n); else ed.append(n); if (!n.nextElementSibling || n.nextElementSibling.tagName === 'FIGURE') n.insertAdjacentHTML('afterend', '<p><br></p>'); const r = document.createRange(); r.setStart(n.nextElementSibling, 0); r.collapse(true); range = r; back(); touched(); return n; }
  async function photos(files) {
    for (const f of files) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast('Please choose a JPG, PNG or WebP photo.', true); continue; }
      const n = insert('<figure contenteditable="false" class="up"><div class="sk"></div></figure>'); uploading++; bar();
      try { const u = await H.api().upload(f), t = document.createElement('div'); t.innerHTML = figHtml({ k: 'img', src: u.url, w: u.w, h: u.h, cap: '', alt: '' }); n.replaceWith(t.firstElementChild); } catch (e) { n.remove(); tail(); fail('Photo upload failed.')(e); }
      uploading--; touched();
    }
  }
  function addLink() {
    const r = inEd() || range; if (!r) { toast('Select the words that should become a link.', true); return; } range = r.cloneRange();
    const n = r.commonAncestorContainer, a = (n.nodeType === 1 ? n : n.parentElement).closest('a'), old = a && ed.contains(a) ? a : null;
    if (!old && r.collapsed) { toast('Select the words that should become a link.', true); return; }
    form({ title: old ? 'Change Link' : 'Add Link', text: old ? 'Leave it empty to remove the link.' : '', yes: 'Save link', fields: [['u', 'Link', 'text', `value="${esc(old ? old.getAttribute('href') : '')}" placeholder="https://" autocomplete="off"${old ? '' : ' required'}`]], run: async (v) => {
      let u = v.u.trim(); if (/^[\w-]+(\.[\w-]+)+(\/|$|\?)/.test(u) && !/\.html/.test(u)) u = 'https://' + u; if (/^[^\s@/:]+@[^\s@]+\.\w+$/.test(u)) u = 'mailto:' + u; if (u && !B.link(u)) throw new Error('Paste a full link that starts with https://'); if (!u && !old) throw new Error('Paste a link.');
      setTimeout(() => { if (old) { if (u) old.setAttribute('href', u); else old.replaceWith(...old.childNodes); } else { back(); cmd('createLink', u); } touched(); }, 0); return u ? 'Link saved' : 'Link removed';
    } });
  }
  function addVideo() {
    const r = inEd(); if (r) range = r.cloneRange();
    form({ title: 'Add a YouTube Video', yes: 'Add video', fields: [['u', 'YouTube link', 'text', 'required placeholder="https://www.youtube.com/watch?v=" autocomplete="off"']], run: async (v) => { const id = B.ytId(v.u.trim()); if (!id) throw new Error('This does not look like a YouTube link.'); setTimeout(() => insert(figHtml({ k: 'video', id, cap: '' })), 0); return 'Video added'; } });
  }
  const TOOLS = { h2: () => setBlock('h2'), h3: () => setBlock('h3'), quote: () => setBlock('blockquote'), note: () => setBlock('address'), b: () => cmd('bold'), i: () => cmd('italic'), ul: () => setList('ul'), ol: () => setList('ol'), link: addLink, video: addVideo, hr: () => insert('<hr>'), undo: () => step(-1), redo: () => step(1), img: () => { const r = inEd(); if (r) range = r.cloneRange(); $('bg-img').click(); } };
  function lit() {
    const b = here(), t = b ? b.tagName : '', on = { h2: t === 'H2', h3: t === 'H3', quote: t === 'BLOCKQUOTE', note: t === 'ADDRESS', ul: t === 'UL', ol: t === 'OL', b: document.queryCommandState('bold') && !/^H/.test(t), i: document.queryCommandState('italic') && t !== 'ADDRESS' };
    $$('[data-tool]').forEach((x) => { if (x.dataset.tool in on) x.setAttribute('aria-pressed', on[x.dataset.tool]); });
  }
  $('bg-tools').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // keep the words selected
  $('bg-tools').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (!b) return; if (!/^(link|video|img)$/.test(b.dataset.tool) && !inEd()) back(); TOOLS[b.dataset.tool](); touched(); lit(); });
  document.addEventListener('selectionchange', () => { if ($('bg-ed').hidden) return; const r = inEd(); if (r) { range = r.cloneRange(); lit(); } });
  $('bg-img').addEventListener('change', (e) => { const f = [...e.target.files]; e.target.value = ''; photos(f); });
  cmd('defaultParagraphSeparator', 'p'); cmd('styleWithCSS', false);
  ed.addEventListener('keydown', (e) => {
    if (e.target !== ed) return; const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === 'k') { e.preventDefault(); e.stopPropagation(); addLink(); }
    if ((e.metaKey || e.ctrlKey) && (k === 'z' || k === 'y')) { e.preventDefault(); step(k === 'y' || e.shiftKey ? 1 : -1); return; }
    if (k === 'enter' && !e.shiftKey) { const b = here(); if (b && /^(BLOCKQUOTE|ADDRESS|H2|H3)$/.test(b.tagName) && !b.textContent.trim()) { e.preventDefault(); setBlock(b.tagName.toLowerCase()); touched(); lit(); } }
    if (k === 'backspace') { const r = inEd(), b = here(); if (r && r.collapsed && b && !b.textContent.trim() && /^(H2|H3|BLOCKQUOTE|ADDRESS)$/.test(b.tagName)) { e.preventDefault(); setBlock(b.tagName.toLowerCase()); touched(); lit(); } }
  });
  ed.addEventListener('input', () => { if (!ed.textContent.trim() && !ed.querySelector('figure,hr,ul,ol,h2,h3,blockquote,address')) { if (!ed.querySelector('p')) { ed.innerHTML = '<p><br></p>'; range = null; back(); } } touched(); });
  ed.addEventListener('beforeinput', (e) => { if (/^history/.test(e.inputType) && e.target === ed) { e.preventDefault(); step(e.inputType === 'historyUndo' ? -1 : 1); } });
  ed.addEventListener('paste', (e) => {
    if (e.target.closest('input')) return; e.preventDefault(); const d = e.clipboardData, html = d.getData('text/html'), txt = d.getData('text/plain'), files = [...d.files].filter((f) => /^image\//.test(f.type));
    if (files.length && !txt) return photos(files);
    const doc = new DOMParser().parseFromString(html || '<p>' + esc(txt).replace(/\r/g, '').replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p>', 'text/html'), { blocks, lost } = toBlocks(doc.body); if (!blocks.length) return;
    if (blocks.length === 1 && blocks[0].k === 'p') cmd('insertHTML', runHtml(blocks[0].c)); // a few words: put them in the line
    else { record(); if (!getSelection().isCollapsed) cmd('delete'); let at = here(); const t = document.createElement('div'); t.innerHTML = toHtml(blocks); const n = [...t.children], last = n[n.length - 1]; if (!at) ed.append(...n); else if (!at.textContent.trim() && !/^(FIGURE|HR)$/.test(at.tagName)) at.replaceWith(...n); else at.after(...n); tail(); const r = document.createRange(); r.selectNodeContents(last); r.collapse(false); range = r; back(); }
    if (lost) toast('Text pasted. Add the photos with the photo button.'); touched(); (getSelection().anchorNode?.parentElement)?.scrollIntoView({ block: 'nearest' });
  });
  ed.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  ed.addEventListener('drop', (e) => { const f = [...e.dataTransfer.files]; if (f.length) { e.preventDefault(); const t = topOf(e.target); if (t) { const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); range = r; back(); } photos(f); } });
  ed.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fig]'); if (e.target.closest('a')) e.preventDefault(); if (!b) return; record(); const f = b.closest('figure');
    if (b.dataset.fig === 'del') { f.remove(); tail(); } else if (b.dataset.fig === 'up' && f.previousElementSibling) f.previousElementSibling.before(f); else if (b.dataset.fig === 'down' && f.nextElementSibling) f.nextElementSibling.after(f); tail(); touched(); f.scrollIntoView({ block: 'nearest' });
  });

  /* ---------- settings beside the text ---------- */
  function coverUi() { const u = B.img(E.cover_url.value); $('bg-cover').classList.toggle('has', !!u); $('bg-cover-p').innerHTML = u ? `<img src="${esc(u)}" alt="">` : ic('photo'); $('bg-cover-t').textContent = u ? 'Replace photo' : 'Add a cover photo'; $('bg-cover-s').hidden = !!u; $('bg-cover-x').hidden = $('bg-alt-w').hidden = $('bg-art-w').hidden = !u; }
  async function setCover(f) {
    if (!f) return; if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Please choose a JPG, PNG or WebP photo.', true); const me = cur;
    uploading++; bar(); $('bg-cover-t').textContent = 'Uploading…'; try { const u = await H.api().upload(f); if (cur === me) E.cover_url.value = u.url; } catch (e) { fail('Photo upload failed.')(e); } uploading--; coverUi(); touched();
  }
  $('bg-cover-f').addEventListener('change', (e) => { setCover(e.target.files[0]); e.target.value = ''; });
  $('bg-cover-x').addEventListener('click', () => { E.cover_url.value = ''; coverUi(); touched(); });
  ['dragover', 'dragleave', 'drop'].forEach((t) => $('bg-cover').addEventListener(t, (e) => { e.preventDefault(); $('bg-cover').classList.toggle('over', t === 'dragover'); if (t === 'drop') setCover(e.dataTransfer.files[0]); }));
  $('bg-form').addEventListener('input', (e) => { if (e.target.closest('#bg-body')) return; if (e.target === E.slug) { autoSlug = false; const c = e.target.value; e.target.value = c.toLowerCase().replace(/[^a-z0-9-]+/g, '-'); } if (e.target === E.title) { e.target.value = e.target.value.replace(/\n/g, ' '); grow(); } touched(); });
  E.slug.addEventListener('blur', () => { E.slug.value = B.slugify(E.slug.value); if (!E.slug.value) autoSlug = true; touched(); });
  E.title.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ed.focus(); } });
  $('bg-form').addEventListener('submit', (e) => e.preventDefault());
  $('bg-save').addEventListener('click', () => save('draft')); $('bg-pub').addEventListener('click', () => save('published')); $('bg-back').addEventListener('click', () => close());
  $('bg-more').addEventListener('click', (e) => menu(e.currentTarget, items(cur).filter((x) => !x || x[1] !== 'Edit')));
  $('bg-view').addEventListener('click', () => { const c = collect(); try { localStorage.setItem('skd-blog-preview', JSON.stringify({ ...c, title: c.title || 'Title of your post' })); } catch (e) { return toast('This browser is out of storage space.', true); } window.open('article.html?preview=1', 'skd-preview'); });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && H.view() === 'blog' && !$('bg-ed').hidden) { e.preventDefault(); if (changed()) save(cur.status); } });
  addEventListener('beforeunload', (e) => { if (changed()) e.preventDefault(); }); addEventListener('resize', () => { if (!$('bg-ed').hidden) grow(); });
  $('bg-q').addEventListener('input', draw); $('bg-cat').addEventListener('input', draw); phone.addEventListener('change', draw);
  document.addEventListener('click', (e) => { const m = e.target.closest('[data-bmenu]'), p = e.target.closest('[data-post]'); if (e.target.closest('.pop')) return; if (m) menu(m, items(byId(m.dataset.bmenu))); else if (e.target.closest('[data-bnew]')) { if (H.view() !== 'blog') go('blog'); create(); } else if (p) open(p.dataset.post); });

  /* text that was not saved last time (browser closed, power cut) */
  function unsaved() {
    let b = null; try { b = JSON.parse(localStorage.getItem(BACK)); } catch (e) { /* none */ } const n = $('bg-old'); n.hidden = !b || !!cur; if (n.hidden) return;
    $('bg-old-t').textContent = `"${b.post.title || 'Untitled'}" was not saved ${when(b.at).replace(/^[TY]/, (s) => s.toLowerCase())}.`;
    $('bg-old-y').onclick = () => { const live = byId(b.post.id); if (b.post.id && !live) b.post.id = ''; if (live) { b.post.updated_at = live.updated_at; b.post.status = live.status; } n.hidden = true; edit(b.post); mark(); }; $('bg-old-n').onclick = () => { forget(); n.hidden = true; };
  }
  return { async open() { if (!loaded) $('bg-rows').innerHTML = '<div class="sk" style="height:320px"></div>'; await load(); if (loaded) unsaved(); }, create: async () => { go('blog'); if (!loaded) await load(); create(); }, busy: changed };
}
