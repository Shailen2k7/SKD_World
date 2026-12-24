/* SKD Group CRM: plots, enquiries, follow-ups. Used only by admin.html.
   Live mode uses Supabase (schema.sql + crm.sql). Demo mode keeps everything in this browser. */
const D = window.SKDPlots, F = D.fmt, cfg = window.SKD_CONFIG || {};
const $ = (id) => document.getElementById(id);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeImg = (u) => (/^(https:\/\/|assets\/|data:image\/)/.test(u || '') ? u : '');

const STAGES = [['new', 'New'], ['contacted', 'Contacted'], ['visit_booked', 'Visit booked'], ['visited', 'Visited'], ['negotiating', 'Negotiating'], ['won', 'Won'], ['lost', 'Lost']];
const STAGE = Object.fromEntries(STAGES);
const STATUS = { available: 'Available', on_hold: 'On hold', sold: 'Sold' };
const SOURCE = { website: 'Website', whatsapp: 'WhatsApp', phone: 'Phone call', walk_in: 'Walk-in', referral: 'Referral', social: 'Social media', other: 'Other' };
const NOTE = { note: 'Note', call: 'Call', whatsapp: 'WhatsApp', visit: 'Visit', stage: 'Stage' };
const PLOT_COLS = ['project', 'sector', 'location', 'plot_no', 'size', 'size_unit', 'price_cr', 'status', 'registry', 'corner', 'park_facing', 'facing', 'road', 'features', 'photo_url', 'map_url', 'notes', 'featured', 'published', 'sort'];
const PRIV_COLS = ['owner_name', 'owner_phone', 'cost_cr', 'hold_for', 'hold_until', 'sold_to', 'sold_cr', 'sold_on', 'notes'];
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

const IC = {
  call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.800 19.800 0 0 1-8.600-3 19.500 19.500 0 0 1-6-6 19.800 19.800 0 0 1-3-8.700A2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm5.300 14.100c-.2.6-1.300 1.200-1.800 1.200-.5.1-1 .1-3.300-.8-2.800-1.100-4.500-3.900-4.700-4.100-.1-.2-1.100-1.500-1.100-2.800 0-1.300.7-2 1-2.300.2-.3.5-.3.700-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.400c-.1.1-.3.3-.1.6.2.3.7 1.200 1.600 2 1.100 1 2 1.300 2.300 1.400.3.1.5.1.600-.1l.9-1c.2-.3.4-.2.6-.1l1.900.9c.3.1.5.2.5.3.1.2.1.7-.1 1.200z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  dup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
};
$('p-del').innerHTML = $('l-del').innerHTML = IC.del; $('p-dup').innerHTML = IC.dup;

/* ---------- small helpers ---------- */
function toast(msg, bad) {
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
  (document.querySelector('dialog[open]') || document.body).appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, bad ? 5000 : 2400);
}
const fail = (what) => (e) => { console.error(e); toast((what + ' ' + (e.message || '')).trim(), true); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const today = () => inDays(0);
function day(s) { // "Today", "Tomorrow", "3 Jan"
  if (!s) return '';
  if (s === today()) return 'Today'; if (s === inDays(1)) return 'Tomorrow'; if (s === inDays(-1)) return 'Yesterday';
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(y !== new Date().getFullYear() && { year: 'numeric' }) });
}
const when = (ts) => { const d = new Date(ts); return isNaN(d) ? '' : day(iso(d)) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
const digits = (p) => String(p || '').replace(/\D/g, '');
const phoneKey = (p) => digits(p).slice(-10);
function intl(p) { // number for tel: and wa.me, assuming India when no country code is given
  const d = digits(p).replace(/^0+/, '');
  return d.length === 10 ? '91' + d : d;
}
const waTo = (phone, text) => `https://wa.me/${intl(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}`;
const crore = (n) => (n === null || n === undefined || n === '' ? '' : '₹' + (+n).toFixed(2) + ' Cr');
const plotName = (p) => `${F.title(p)}, ${F.place(p)}`;

async function compress(file, max = 1600, type = 'image/webp', q = 0.82) {
  const bmp = await createImageBitmap(file), s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * s), height: Math.round(bmp.height * s) });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('This image could not be read.'))), type, q));
}

/* ---------- backends ---------- */
function demoApi() {
  const KEY = 'skd-crm-demo';
  let plots = D.loadDemo(), db;
  const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
  const seed = () => ({ seq: 10, priv: {}, hist: [], notes: [{ id: 1, lead_id: 2, kind: 'call', body: 'Spoke for 10 minutes. Wants a corner plot.', author: 'demo', created_at: ago(20) }], leads: [
    { id: 1, name: 'Sample: Website enquiry', phone: '9000000001', interest: 'Plots on the Yamuna Expressway', message: 'Looking for 300 sq m in Sector 18.', details: { City: 'Delhi' }, page: '/plots.html', kind: 'site_visit', status: 'new', source: 'website', created_at: ago(2) },
    { id: 2, name: 'Sample: Follow-up due', phone: '9000000002', interest: 'Plots on the Yamuna Expressway', budget: '₹2.5 Cr', details: {}, kind: 'manual', status: 'negotiating', source: 'referral', assigned_to: 'Sales', follow_up: today(), plot_id: 'seed-7C263', created_at: ago(90) },
    { id: 3, name: 'Sample: Visit this week', phone: '9000000003', interest: 'SKD Anandvan, Dholera', details: { 'Preferred visit date': inDays(3) }, page: '/contact.html', kind: 'site_visit', status: 'visit_booked', source: 'website', follow_up: inDays(3), created_at: ago(50) }] });
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* fresh start */ }
  db = db || seed();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); D.saveDemo(plots); } catch (e) { throw new Error('This browser is out of storage space.'); } };
  const log = (id, field, a, b) => db.hist.unshift({ plot_id: id, field, old_value: a, new_value: b, author: 'demo', created_at: new Date().toISOString() });
  return {
    async load() { return { plots: plots.map((p) => ({ ...p })), leads: db.leads.map((l) => ({ ...l })), priv: Object.entries(db.priv).map(([plot_id, v]) => ({ plot_id, ...v })), ready: true }; },
    async addPlot(p) { const row = D.norm({ ...p, id: 'p-' + Math.random().toString(36).slice(2), updated_at: new Date().toISOString() }); plots.push(row); log(row.id, 'added', null, row.status); save(); return row; },
    async patchPlot(id, x) {
      plots = plots.map((p) => { if (p.id !== id) return p; const n = D.norm({ ...p, ...x, updated_at: new Date().toISOString() });
        if (n.status !== p.status) log(id, 'status', p.status, n.status); if (n.price_cr !== p.price_cr) log(id, 'price', p.price_cr, n.price_cr); if (n.published !== p.published) log(id, 'published', String(p.published), String(n.published)); return n; });
      save();
    },
    async delPlot(id) { plots = plots.filter((p) => p.id !== id); delete db.priv[id]; db.leads.forEach((l) => { if (l.plot_id === id) l.plot_id = null; }); save(); },
    async savePriv(id, x) { db.priv[id] = x; save(); },
    async history(id) { return db.hist.filter((h) => h.plot_id === id); },
    async upload(file) { const b = await compress(file, 1100, 'image/jpeg', 0.78); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); },
    async addLead(l) { const row = { details: {}, ...l, id: ++db.seq, created_at: new Date().toISOString() }; db.leads.push(row); save(); return row; },
    async patchLead(id, x) { Object.assign(db.leads.find((l) => l.id === id), x); save(); },
    async delLead(id) { db.leads = db.leads.filter((l) => l.id !== id); db.notes = db.notes.filter((n) => n.lead_id !== id); save(); },
    async notes(id) { return db.notes.filter((n) => n.lead_id === id).sort((a, b) => b.id - a.id); },
    async addNote(lead_id, kind, body) { db.notes.push({ id: ++db.seq, lead_id, kind, body, author: 'demo', created_at: new Date().toISOString() }); save(); },
    team: { list: async () => db.team || (db.team = [{ email: 'main.admin@example.com', name: 'Main admin', role: 'owner' }]),
      add: async (x) => { if (db.team.some((m) => m.email === x.email)) throw new Error('This person is already on the team.'); db.team.push({ email: x.email, name: x.name, role: 'member' }); save(); },
      remove: async (x) => { db.team = db.team.filter((m) => m.email !== x.email); save(); }, password: async () => {}, own: async () => {} },
    reset() { localStorage.removeItem(KEY); localStorage.removeItem(D.KEY); },
  };
}

function liveApi(sb) {
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const one = (rows) => { if (!rows || !rows.length) throw new Error('Nothing was changed. Please sign in again.'); return rows[0]; };
  async function all(table, order, asc) { // Supabase returns 1,000 rows at a time
    const out = [];
    for (let i = 0; ; i += 1000) {
      const rows = ok(await sb.from(table).select('*').order(order, { ascending: asc }).range(i, i + 999));
      out.push(...rows); if (rows.length < 1000) return out;
    }
  }
  return {
    async load() {
      const [plots, leads, priv] = await Promise.all([all('plots', 'id', true), all('leads', 'id', false),
        all('plot_private', 'plot_id', true).catch((e) => { if (/PGRST205|42P01/.test(e.code)) return null; throw e; })]);
      return { plots: plots.map(D.norm), leads, priv: priv || [], ready: !!priv };
    },
    async addPlot(p) { return D.norm(one(ok(await sb.from('plots').insert(pick(D.norm(p), PLOT_COLS)).select()))); },
    async patchPlot(id, x) { one(ok(await sb.from('plots').update(pick(x, PLOT_COLS)).eq('id', id).select('id'))); },
    async delPlot(id) { one(ok(await sb.from('plots').delete().eq('id', id).select('id'))); },
    async savePriv(plot_id, x) { ok(await sb.from('plot_private').upsert({ plot_id, ...x })); },
    async history(id) { return ok(await sb.from('plot_history').select('*').eq('plot_id', id).order('id', { ascending: false }).limit(50)); },
    async upload(file) {
      const blob = await compress(file), ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg'; // some browsers cannot make WebP
      const path = `plots/${today()}/${crypto.randomUUID()}.${ext}`;
      ok(await sb.storage.from('plot-photos').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }));
      return sb.storage.from('plot-photos').getPublicUrl(path).data.publicUrl;
    },
    async addLead(l) { return one(ok(await sb.from('leads').insert({ kind: 'manual', ...l }).select())); },
    async patchLead(id, x) { one(ok(await sb.from('leads').update(x).eq('id', id).select('id'))); },
    async delLead(id) { one(ok(await sb.from('leads').delete().eq('id', id).select('id'))); },
    async notes(id) { return ok(await sb.from('lead_notes').select('*').eq('lead_id', id).order('id', { ascending: false }).limit(200)); },
    team: Object.fromEntries(['list', 'add', 'remove', 'password'].map((action) => [action, async (x) => {
      const { data, error } = await sb.functions.invoke('team', { body: { action, ...x } });
      if (error) {
        const res = error.context, body = res && res.json ? await res.json().catch(() => null) : null;
        const e = new Error((body && body.error) || 'The team function did not answer.'); e.setup = !(body && body.error); throw e;
      }
      return data.team;
    }]).concat([['own', async (password) => ok(await sb.auth.updateUser({ password }))]])),
    async addNote(lead_id, kind, body) { ok(await sb.from('lead_notes').insert({ lead_id, kind, body })); },
  };
}

/* ---------- state ---------- */
let api, PLOTS = [], LEADS = [], PRIV = {}, READY = false, layout = 'list', lastTop = null;
const sel = new Set();
const plotById = (id) => PLOTS.find((p) => p.id === id);
const leadById = (id) => LEADS.find((l) => String(l.id) === String(id));
const open = (l) => l.status !== 'won' && l.status !== 'lost' && l.status !== 'closed';
const needSetup = () => { if (READY) return false; toast('Run crm.sql in Supabase first. See the note at the top.', true); return true; };

async function refresh(quiet) {
  let r;
  try { r = await api.load(); } catch (e) { if (!quiet) fail('Could not load data.')(e); return; }
  PLOTS = D.sortList(r.plots); PRIV = Object.fromEntries(r.priv.map((x) => [x.plot_id, x])); READY = r.ready;
  LEADS = r.leads.map((l) => ({ ...l, status: l.status || 'new', source: l.source || 'website', details: l.details && typeof l.details === 'object' ? l.details : {} }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const top = Math.max(0, ...LEADS.map((l) => +l.id || 0));
  if (lastTop !== null && top > lastTop && quiet) toast('New enquiry received');
  lastTop = top;
  [...sel].forEach((id) => plotById(id) || sel.delete(id));
  $('b-setup').hidden = READY;
  render();
}
function render() { fillFilters(); renderDash(); renderPlots(); renderLeads(); }

function go(v) {
  if (!['dashboard', 'plots', 'enquiries', 'team'].includes(v)) v = 'dashboard';
  $$('[data-view]').forEach((s) => { s.hidden = s.dataset.view !== v; });
  $$('[data-go]').forEach((b) => (b.dataset.go === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (v === 'team') loadTeam();
  if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
  window.scrollTo(0, 0);
}
function options(el, first, pairs) { const v = el.value; el.innerHTML = `<option value="">${first}</option>` + pairs.map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(''); el.value = pairs.some(([a]) => a === v) ? v : ''; }
function fillFilters() {
  const uniq = (a) => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));
  options($('p-sector'), 'All sectors', uniq(PLOTS.map((p) => p.sector)).map((s) => [s, s]));
  options($('l-stage'), 'All stages', STAGES);
  const people = uniq(LEADS.map((l) => l.assigned_to));
  options($('l-who'), 'Everyone', people.map((s) => [s, s]).concat([['-', 'Not assigned']]));
  $('people').innerHTML = people.map((p) => `<option>${esc(p)}</option>`).join('');
}

/* ---------- dashboard ---------- */
const contactBtns = (l) => (intl(l.phone).length < 8 ? '' : `<a class="ib" href="tel:+${intl(l.phone)}" aria-label="Call ${esc(l.name)}">${IC.call}</a><a class="ib wa" href="${esc(waTo(l.phone))}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(l.name)}">${IC.wa}</a>`);
const leadItem = (l, sub, late) => `<div class="item"><button class="t" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span class="${late ? 'late' : ''}">${esc(sub)}</span></button>${contactBtns(l)}</div>`;
const list = (rows, none, n = 6) => (rows.length ? rows.slice(0, n).join('') + (rows.length > n ? `<button class="lnk" data-go="enquiries">${rows.length - n} more</button>` : '') : `<p class="empty">${none}</p>`);
function renderDash() {
  const t = today(), wk = inDays(7), byDate = (a, b) => a.follow_up.localeCompare(b.follow_up);
  const fresh = LEADS.filter((l) => l.status === 'new'), due = LEADS.filter((l) => open(l) && l.follow_up && l.follow_up <= t).sort(byDate);
  const week = LEADS.filter((l) => open(l) && l.follow_up > t && l.follow_up <= wk).sort(byDate);
  const av = PLOTS.filter((p) => p.status === 'available'), val = av.reduce((s, p) => s + (p.price_cr || 0), 0);
  const k = (label, n, go2, hot) => `<button class="card kpi${hot ? ' hot' : ''}" data-go="${go2}"><small>${label}</small><b>${n}</b></button>`;
  $('kpis').innerHTML = k('New enquiries', fresh.length, 'enquiries', fresh.length) + k('Follow-ups due', due.length, 'enquiries', due.length) + k('Plots available', av.length, 'plots') + k('Value available', crore(val), 'plots');
  $('n-new').hidden = !fresh.length; $('n-new').textContent = fresh.length;
  document.title = (fresh.length ? `(${fresh.length}) ` : '') + 'CRM · SKD Group';
  $('d-due').innerHTML = list(due.map((l) => leadItem(l, `${l.follow_up < t ? 'Overdue since ' + day(l.follow_up) : 'Today'} · ${STAGE[l.status] || l.status}`, l.follow_up < t)), 'Nothing is due today.');
  $('d-new').innerHTML = list(fresh.map((l) => leadItem(l, `${when(l.created_at)} · ${l.interest || SOURCE[l.source] || ''}`)), 'No new enquiries waiting.');
  $('d-week').innerHTML = list(week.map((l) => leadItem(l, `${day(l.follow_up)} · ${STAGE[l.status] || l.status}`)), 'No visits or follow-ups in the next 7 days.');
  const hold = PLOTS.filter((p) => p.status === 'on_hold');
  $('d-hold').innerHTML = hold.length ? hold.slice(0, 8).map((p) => { const x = PRIV[p.id] || {}, late = x.hold_until && x.hold_until < t;
    return `<div class="item"><button class="t" data-plot="${esc(p.id)}"><b>${esc(plotName(p))}</b><span class="${late ? 'late' : ''}">${esc([x.hold_for && 'For ' + x.hold_for, x.hold_until ? (late ? 'Hold ended ' : 'Until ') + day(x.hold_until) : 'No end date'].filter(Boolean).join(' · '))}</span></button></div>`; }).join('') : '<p class="empty">No plots are on hold.</p>';
  const g = {};
  PLOTS.forEach((p) => { const r = g[F.place(p)] = g[F.place(p)] || { available: 0, on_hold: 0, sold: 0, v: 0 }; r[p.status]++; if (p.status === 'available') r.v += p.price_cr || 0; });
  $('d-inv').innerHTML = '<thead><tr><th>Location</th><th>Available</th><th>On hold</th><th>Sold</th><th>Value available</th></tr></thead><tbody>' +
    Object.keys(g).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map((n) => `<tr><td>${esc(n)}</td><td>${g[n].available}</td><td>${g[n].on_hold}</td><td>${g[n].sold}</td><td>${crore(g[n].v)}</td></tr>`).join('') + '</tbody>';
}

/* ---------- plots ---------- */
const thumb = (p) => safeImg(p.photo_url) || (p.project === 'anandvan' ? 'assets/anandvan/av-homes.jpg' : 'assets/img/yamuna-home-1.jpg');
const choice = (cls, attr, id, map, v, label) => `<select class="st ${esc(cls)}" ${attr}="${esc(id)}" aria-label="${esc(label)}">${(map.some(([a]) => a === v) ? map : [[v, v], ...map]).map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const statusSel = (p) => choice(p.status, 'data-status', p.id, Object.entries(STATUS), p.status, 'Status of ' + F.title(p));
const pubSw = (p) => `<label class="sw"><input type="checkbox" data-pub="${esc(p.id)}"${p.published ? ' checked' : ''} aria-label="Show ${esc(F.title(p))} on website"><span></span></label>`;
const ckBox = (p) => `<input type="checkbox" class="ck" data-sel="${esc(p.id)}"${sel.has(p.id) ? ' checked' : ''} aria-label="Select ${esc(F.title(p))}">`;
function shownPlots() {
  const q = $('p-q').value.trim().toLowerCase(), pr = $('p-project').value, se = $('p-sector').value, st = $('p-status').value, so = $('p-sort').value;
  const rows = PLOTS.filter((p) => { const x = PRIV[p.id] || {};
    return (!pr || p.project === pr) && (!se || p.sector === se) && (!st || (st === 'hidden' ? !p.published : p.status === st)) &&
      (!q || [F.title(p), F.place(p), F.tags(p).join(' '), p.notes, x.owner_name, x.owner_phone, x.hold_for, x.sold_to, x.notes].join(' ').toLowerCase().includes(q)); });
  const price = (p, none) => (p.price_cr === null ? none : p.price_cr);
  if (so === 'updated') rows.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  if (so === 'low') rows.sort((a, b) => price(a, 1e9) - price(b, 1e9));
  if (so === 'high') rows.sort((a, b) => price(b, -1) - price(a, -1));
  if (so === 'size') rows.sort((a, b) => F.sqm(b) - F.sqm(a));
  return rows;
}
function renderPlots() {
  const rows = shownPlots();
  $('p-rows').innerHTML = rows.map((p) => `<tr class="${p.published ? '' : 'off'}"><td>${ckBox(p)}</td><td><img class="th-img" src="${esc(thumb(p))}" alt="" loading="lazy"></td>
    <td><button class="nm" data-plot="${esc(p.id)}"><b>${esc(F.title(p))}${p.featured ? ' ★' : ''}</b><span>${esc(F.place(p))}</span></button></td>
    <td>${esc(F.sizeMain(p))}<span class="sub">${esc(F.sizeAlt(p))}</span></td><td><b>${esc(F.price(p))}</b></td>
    <td>${p.registry ? (p.registry === 'registered' ? 'Registered' : 'Unregistered') : '<span class="sub">Not shown</span>'}</td>
    <td>${statusSel(p)}</td><td>${pubSw(p)}</td><td><div class="acts"><button class="ib" data-plot="${esc(p.id)}" aria-label="Edit ${esc(F.title(p))}">${IC.edit}</button></div></td></tr>`).join('');
  $('p-cards').innerHTML = rows.map((p) => `<div class="mcard ${p.published ? '' : 'off'}"><img class="th-img" src="${esc(thumb(p))}" alt="" loading="lazy"><div>
    <button class="nm" data-plot="${esc(p.id)}"><b>${esc(F.title(p))} · ${esc(F.price(p))}</b><span>${esc(F.place(p))} · ${esc(F.sizeMain(p))}</span></button>
    <div class="row">${ckBox(p)}${statusSel(p)}<span style="flex:1"></span>${pubSw(p)}</div></div></div>`).join('');
  $('p-none').hidden = rows.length > 0;
  $('p-all').checked = rows.length > 0 && rows.every((p) => sel.has(p.id));
  $('bulk').hidden = !sel.size; $('bulk-n').textContent = `${sel.size} selected`;
}

/* ---------- enquiries ---------- */
const stageSel = (l) => choice(l.status, 'data-stage', l.id, STAGES, l.status, 'Stage of ' + l.name);
const fu = (l) => (l.follow_up ? `<span class="${open(l) && l.follow_up < today() ? 'late' : ''}">${esc(day(l.follow_up))}</span>` : '');
function shownLeads() {
  const q = $('l-q').value.trim().toLowerCase(), st = $('l-stage').value, w = $('l-who').value, qd = digits(q);
  return LEADS.filter((l) => (!st || l.status === st) && (!w || (w === '-' ? !l.assigned_to : l.assigned_to === w)) &&
    (!q || [l.name, l.interest, l.message, l.budget, ...Object.values(l.details)].join(' ').toLowerCase().includes(q) || (qd.length > 3 && digits(l.phone).includes(qd))));
}
function renderLeads() {
  const rows = shownLeads(), board = layout === 'board', count = {};
  LEADS.forEach((l) => { const k = phoneKey(l.phone); count[k] = (count[k] || 0) + 1; });
  const rep = (l) => (count[phoneKey(l.phone)] > 1 ? ` · ${count[phoneKey(l.phone)]} enquiries` : '');
  $('l-list').hidden = board; $('l-board').hidden = !board;
  if (board) {
    const cols = STAGES.concat([...new Set(rows.map((l) => l.status))].filter((s) => !STAGE[s]).map((s) => [s, s]));
    $('l-board').innerHTML = cols.map(([s, name]) => { const c = rows.filter((l) => l.status === s);
      return `<div class="col" data-col="${esc(s)}"><h2>${esc(name)}<span>${c.length}</span></h2>${c.map((l) => `<div class="lc" draggable="true" data-drag="${esc(l.id)}"><button class="nm" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span>${esc(l.interest || SOURCE[l.source] || '')}</span></button><div class="row"><span class="sub">${fu(l) || esc(day(iso(new Date(l.created_at))))}</span>${contactBtns(l)}</div></div>`).join('')}</div>`; }).join('');
    return;
  }
  $('l-rows').innerHTML = rows.map((l) => `<tr><td><button class="nm" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span>${esc(l.phone + rep(l))}</span></button></td>
    <td>${esc(l.interest || '')}<span class="sub">${esc(SOURCE[l.source] || l.source)}</span></td><td>${esc(when(l.created_at))}</td><td>${stageSel(l)}</td><td>${fu(l)}</td><td>${esc(l.assigned_to || '')}</td><td><div class="acts">${contactBtns(l)}</div></td></tr>`).join('');
  $('l-cards').innerHTML = rows.map((l) => `<div class="mcard l"><div><button class="nm" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span>${esc(l.interest || SOURCE[l.source] || '')} · ${esc(when(l.created_at))}${esc(rep(l))}</span></button>
    <div class="row">${stageSel(l)}<span class="sub" style="flex:1">${fu(l)}</span>${contactBtns(l)}</div></div></div>`).join('');
  $('l-none').hidden = rows.length > 0;
  $('l-none').textContent = LEADS.length ? 'No enquiries match these filters.' : 'No enquiries yet. Forms sent on the website appear here.';
}
async function setStage(l, to) {
  if (!l || l.status === to) return;
  const from = l.status;
  try {
    await api.patchLead(l.id, { status: to });
    if (READY) await api.addNote(l.id, 'stage', `${STAGE[from] || from} to ${STAGE[to] || to}`);
    toast(`${l.name}: ${STAGE[to] || to}`);
    const p = plotById(l.plot_id);
    if (to === 'won' && p && p.status !== 'sold' && confirm(`Mark ${plotName(p)} as sold too? It will come off the website.`)) {
      await api.patchPlot(p.id, { status: 'sold' });
      if (READY) await api.savePriv(p.id, { ...pick(PRIV[p.id] || {}, PRIV_COLS), sold_to: l.name, sold_on: today() });
    }
  } catch (e) { fail('Could not save.')(e); }
  await refresh();
}

/* ---------- drawers: shared ---------- */
const pd = $('pd'), ld = $('ld'), pf = $('pf'), lf = $('lf');
let dirty = false, plotId = '', leadId = '';
function show(d) { dirty = false; if (!d.open) d.showModal(); d.querySelector('.db').scrollTop = 0; }
function tryClose(d) { if (dirty && !confirm('Close without saving your changes?')) return; dirty = false; d.close(); }
[pd, ld].forEach((d) => {
  d.addEventListener('input', (e) => { if (e.target.id !== 'ph-file') dirty = true; });
  d.addEventListener('cancel', (e) => { e.preventDefault(); tryClose(d); });
  $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => tryClose(d)));
});
window.addEventListener('beforeunload', (e) => { if (dirty && (pd.open || ld.open)) e.preventDefault(); });
async function busy(form, fn) { const b = form.querySelector('[type=submit]'), t = b.textContent; b.disabled = true; b.textContent = 'Saving…'; try { await fn(); } catch (e) { fail('Could not save.')(e); } finally { b.disabled = false; b.textContent = t; } }

/* ---------- plot drawer ---------- */
function openPlot(p, copy) {
  const n = D.norm(p || { sort: 100 }), x = (!copy && p && PRIV[p.id]) || {};
  plotId = !copy && p ? p.id : '';
  pf.reset();
  $('pd-t').textContent = plotId ? 'Edit ' + F.title(n) : copy ? 'Duplicate Plot' : 'Add Plot';
  ['project', 'sector', 'location', 'plot_no', 'size_unit', 'status', 'registry', 'facing', 'road', 'photo_url', 'map_url', 'notes', 'sort'].forEach((k) => { pf.elements[k].value = n[k]; });
  if (copy) pf.plot_no.value = '';
  pf.size.value = n.size || ''; pf.price_cr.value = n.price_cr ?? ''; pf.on_request.checked = !!plotId && n.price_cr === null; pf.features.value = n.features.join(', ');
  ['corner', 'park_facing', 'published', 'featured'].forEach((k) => { pf.elements[k].checked = n[k]; });
  PRIV_COLS.forEach((k) => { pf.elements['x_' + k].value = x[k] ?? ''; });
  $('priv').hidden = !READY; $('p-del').hidden = $('p-dup').hidden = !plotId;
  const ls = plotId ? LEADS.filter((l) => l.plot_id === plotId) : [];
  $('p-links').hidden = !ls.length; $('p-leads').innerHTML = ls.map((l) => leadItem(l, `${STAGE[l.status] || l.status}${l.follow_up ? ' · ' + day(l.follow_up) : ''}`)).join('');
  $('p-hist').hidden = true;
  if (plotId && READY) { const id = plotId; api.history(id).then((h) => { if (plotId !== id) return; $('p-hist').hidden = !h.length; $('p-log').innerHTML = h.map((r) => `<li>${esc(histText(r))}<small>${esc(when(r.created_at))}${r.author ? ' · ' + esc(r.author) : ''}</small></li>`).join(''); }).catch(console.error); }
  syncPhoto(); syncPrice(); show(pd); pf.plot_no.focus();
}
function histText(h) {
  if (h.field === 'added') return 'Plot added';
  if (h.field === 'published') return h.new_value === 'true' ? 'Shown on website' : 'Hidden from website';
  if (h.field === 'price') return `Price: ${crore(h.old_value) || 'on request'} to ${crore(h.new_value) || 'on request'}`;
  return `Status: ${STATUS[h.old_value] || h.old_value} to ${STATUS[h.new_value] || h.new_value}`;
}
function syncPrice() { pf.price_cr.disabled = pf.on_request.checked; }
function syncPhoto() {
  const u = safeImg(pf.photo_url.value);
  $('ph-prev').src = thumb({ photo_url: u, project: pf.project.value });
  $('ph-label').textContent = u ? 'Replace this photo' : 'Upload a photo'; $('ph-clear').hidden = !u;
}
pf.on_request.addEventListener('change', syncPrice);
pf.addEventListener('change', (e) => { if (e.target.name === 'project') syncPhoto(); });
$('ph-clear').addEventListener('click', () => { pf.photo_url.value = ''; dirty = true; syncPhoto(); });
async function takePhoto(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Please choose a JPG, PNG or WebP image.', true); return; }
  const save = pf.querySelector('[type=submit]'); save.disabled = true; $('ph-label').textContent = 'Uploading…';
  try { pf.photo_url.value = await api.upload(file); dirty = true; } catch (e) { fail('Photo upload failed.')(e); }
  save.disabled = false; syncPhoto();
}
$('ph-file').addEventListener('change', (e) => { takePhoto(e.target.files[0]); e.target.value = ''; });
['dragenter', 'dragover'].forEach((t) => $('drop').addEventListener(t, (e) => { e.preventDefault(); $('drop').classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => $('drop').addEventListener(t, (e) => { e.preventDefault(); $('drop').classList.remove('over'); }));
$('drop').addEventListener('drop', (e) => takePhoto(e.dataTransfer.files[0]));

const plotKey = (p) => [p.project || 'yamuna', p.sector || '', p.plot_no].map((s) => String(s).trim().toLowerCase()).join('|');
pf.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = (k) => pf.elements[k].value.trim(), bad = (k, m) => { toast(m, true); pf.elements[k].focus(); };
  if (!v('plot_no')) return bad('plot_no', 'Enter the plot number.');
  if (!(+v('size') > 0)) return bad('size', 'Enter the plot size.');
  if (!pf.on_request.checked && !(+v('price_cr') > 0)) return bad('price_cr', 'Enter the price, or tick "Price on request".');
  if (v('map_url') && !/^https:\/\//.test(v('map_url'))) return bad('map_url', 'The map link must start with https://');
  const p = { ...Object.fromEntries(['project', 'sector', 'location', 'plot_no', 'size_unit', 'status', 'registry', 'facing', 'road', 'photo_url', 'map_url', 'notes'].map((k) => [k, v(k)])),
    size: +v('size'), price_cr: pf.on_request.checked ? null : +(+v('price_cr')).toFixed(2), features: v('features').split(',').map((s) => s.trim()).filter(Boolean),
    corner: pf.corner.checked, park_facing: pf.park_facing.checked, published: pf.published.checked, featured: pf.featured.checked, sort: parseInt(v('sort'), 10) || 100 };
  if (PLOTS.some((o) => o.id !== plotId && plotKey(o) === plotKey(p)) && !confirm(`${plotName(D.norm(p))} is already in your list. Save another one?`)) return;
  const x = Object.fromEntries(PRIV_COLS.map((k) => [k, v('x_' + k) || null]));
  busy(pf, async () => {
    const isNew = !plotId;
    if (isNew) plotId = (await api.addPlot(p)).id; else await api.patchPlot(plotId, p);
    if (READY && (PRIV[plotId] || Object.values(x).some(Boolean))) await api.savePriv(plotId, x);
    dirty = false; pd.close(); toast(isNew ? 'Plot added' : 'Plot saved'); await refresh();
  });
});
$('p-dup').addEventListener('click', () => { if (dirty && !confirm('Leave this plot without saving your changes?')) return; openPlot(plotById(plotId), true); });
$('p-del').addEventListener('click', async () => {
  const p = plotById(plotId);
  if (!confirm(`Delete ${plotName(p)}? This also deletes its private details and history, and cannot be undone. To keep the record, mark it Sold instead.`)) return;
  try { await api.delPlot(p.id); dirty = false; pd.close(); toast('Plot deleted'); } catch (e) { fail('Could not delete.')(e); }
  refresh();
});

/* ---------- enquiry drawer ---------- */
function openLead(l) {
  leadId = l ? l.id : ''; const x = l || { status: 'new', source: 'phone', details: {} };
  lf.reset();
  $('ld-t').textContent = l ? l.name : 'Add Enquiry';
  lf.elements.status.innerHTML = (STAGE[x.status] ? STAGES : [[x.status, x.status], ...STAGES]).map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join('');
  lf.elements.plot_id.innerHTML = '<option value="">Not decided</option>' + PLOTS.filter((p) => p.status !== 'sold' || p.id === x.plot_id).map((p) => `<option value="${esc(p.id)}">${esc(`${plotName(p)} · ${F.sizeMain(p)} · ${F.price(p)}`)}</option>`).join('');
  ['name', 'phone', 'interest', 'budget', 'source', 'assigned_to', 'message', 'status', 'follow_up', 'plot_id'].forEach((k) => { lf.elements[k].value = x[k] ?? ''; });
  $('l-top').hidden = $('l-notes').hidden = $('l-del').hidden = !l;
  if (l) {
    const ph = intl(l.phone);
    $('l-contact').innerHTML = ph.length < 8 ? '' : `<a class="btn btn-s btn-line" href="tel:+${ph}">${IC.call}Call</a><a class="btn btn-s btn-green" href="${esc(waTo(l.phone))}" target="_blank" rel="noopener">${IC.wa}WhatsApp</a>`;
    const same = LEADS.filter((o) => o.id !== l.id && phoneKey(o.phone) === phoneKey(l.phone)).length;
    const facts = [['Received', when(l.created_at)], ...Object.entries(l.details).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v]), ['Sent from page', l.page], ['Same phone number', same ? `${same} other ${same > 1 ? 'enquiries' : 'enquiry'}` : '']].filter(([, v]) => v);
    $('l-facts').innerHTML = facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('n-body').value = ''; loadNotes();
  }
  syncShare(); show(ld); if (!l) lf.elements.name.focus();
}
async function loadNotes() {
  const id = leadId; $('n-log').innerHTML = '';
  if (!READY) return;
  try { const n = await api.notes(id); if (id !== leadId) return; $('n-log').innerHTML = n.map((r) => `<li>${esc(r.body)}<small>${NOTE[r.kind] || ''} · ${esc(when(r.created_at))}${r.author ? ' · ' + esc(r.author) : ''}</small></li>`).join(''); } catch (e) { fail('Could not load notes.')(e); }
}
function syncShare() {
  const p = plotById(lf.elements.plot_id.value), b = $('l-share');
  b.hidden = !p || intl(lf.elements.phone.value).length < 8; b.innerHTML = IC.wa + 'Send plot details on WhatsApp';
}
lf.addEventListener('input', syncShare);
$('l-share').addEventListener('click', () => {
  const p = plotById(lf.elements.plot_id.value), t = F.tags(p), link = p.published && p.status !== 'sold' ? F.link(p) : '';
  window.open(waTo(lf.elements.phone.value, [`Hello ${lf.elements.name.value.trim()}, here are the plot details from SKD Group:`, '', `• ${plotName(p)}`, `• ${F.sizeMain(p)} (${F.sizeAlt(p)})`, t.length && '• ' + t.join(', '), p.registry && '• ' + (p.registry === 'registered' ? 'Registered' : 'Unregistered'), `• Price: ${F.price(p)}`, link && '\n' + link, '\nWhen would you like to visit the site?'].filter((s) => s || s === '').join('\n')), '_blank', 'noopener');
});
$$('[data-in]').forEach((b) => b.addEventListener('click', () => { lf.elements.follow_up.value = b.dataset.in ? inDays(+b.dataset.in) : ''; dirty = true; }));
$$('[data-note]').forEach((b) => b.addEventListener('click', async () => {
  if (needSetup()) return;
  const body = $('n-body').value.trim(); if (!body) { toast('Write a short note first.', true); $('n-body').focus(); return; }
  b.disabled = true;
  try { await api.addNote(leadId, b.dataset.note, body); $('n-body').value = ''; toast('Saved'); await loadNotes(); } catch (e) { fail('Could not save the note.')(e); }
  b.disabled = false;
}));
lf.addEventListener('submit', (e) => {
  e.preventDefault(); if (needSetup()) return;
  const v = (k) => lf.elements[k].value.trim();
  if (!v('name')) { toast('Enter a name.', true); lf.elements.name.focus(); return; }
  if (digits(v('phone')).length < 6) { toast('Enter a phone number.', true); lf.elements.phone.focus(); return; }
  const x = { name: v('name'), phone: v('phone'), source: v('source'), ...Object.fromEntries(['interest', 'budget', 'assigned_to', 'message', 'follow_up', 'plot_id'].map((k) => [k, v(k) || null])) };
  const stage = v('status'), typed = $('n-body').value.trim();
  busy(lf, async () => {
    if (leadId) { await api.patchLead(leadId, x); if (typed) await api.addNote(leadId, 'note', typed); } else await api.addLead({ ...x, status: stage });
    dirty = false; const l = leadId && leadById(leadId); ld.close(); toast('Enquiry saved');
    if (l && l.status !== stage) await setStage({ ...l, ...x }, stage); else await refresh();
  });
});
$('l-del').addEventListener('click', async () => {
  if (needSetup()) return;
  const l = leadById(leadId); if (!confirm(`Delete the enquiry from ${l.name} and all its notes? This cannot be undone.`)) return;
  try { await api.delLead(l.id); dirty = false; ld.close(); toast('Enquiry deleted'); } catch (e) { fail('Could not delete.')(e); }
  refresh();
});

/* ---------- page events ---------- */
document.addEventListener('click', (e) => {
  const t = (s) => e.target.closest(s); let b;
  if ((b = t('[data-go]'))) go(b.dataset.go);
  else if (t('[data-add-plot]')) openPlot();
  else if (t('[data-add-lead]')) { if (!needSetup()) openLead(); }
  else if ((b = t('[data-plot]'))) openPlot(plotById(b.dataset.plot));
  else if ((b = t('[data-lead]'))) { if (pd.open) { if (dirty && !confirm('Leave this plot without saving your changes?')) return; pd.close(); } openLead(leadById(b.dataset.lead)); }
  else if ((b = t('[data-layout]'))) { layout = b.dataset.layout; $$('[data-layout]').forEach((x) => x.setAttribute('aria-pressed', x === b)); renderLeads(); }
  else if ((b = t('[data-bulk]'))) bulk(b.dataset.bulk);
});
document.addEventListener('change', async (e) => {
  const el = e.target, d = el.dataset;
  if (d.stage) return setStage(leadById(d.stage), el.value);
  if (d.sel) { el.checked ? sel.add(d.sel) : sel.delete(d.sel); return renderPlots(); }
  if (el.id === 'p-all') { shownPlots().forEach((p) => (el.checked ? sel.add(p.id) : sel.delete(p.id))); return renderPlots(); }
  if (!d.status && !d.pub) return;
  const p = plotById(d.status || d.pub);
  try { await api.patchPlot(p.id, d.status ? { status: el.value } : { published: el.checked }); toast(d.status ? `${F.title(p)}: ${STATUS[el.value]}` : `${F.title(p)} ${el.checked ? 'shown on' : 'hidden from'} website`); } catch (err) { fail('Could not save.')(err); }
  refresh();
});
async function bulk(what) {
  if (what === 'clear') { sel.clear(); return renderPlots(); }
  const ids = [...sel], x = what === 'show' ? { published: true } : what === 'hide' ? { published: false } : { status: what };
  const label = what === 'show' ? 'show on the website' : what === 'hide' ? 'hide from the website' : `mark as ${STATUS[what].toLowerCase()}`;
  if (!confirm(`${ids.length} plot${ids.length > 1 ? 's' : ''}: ${label}?`)) return;
  let n = 0; for (const id of ids) { try { await api.patchPlot(id, x); n++; } catch (e) { console.error(e); } }
  toast(`${n} of ${ids.length} plots updated`, n < ids.length); sel.clear(); refresh();
}
['p-q', 'p-project', 'p-sector', 'p-status', 'p-sort'].forEach((id) => $(id).addEventListener('input', renderPlots));
['l-q', 'l-stage', 'l-who'].forEach((id) => $(id).addEventListener('input', renderLeads));
window.addEventListener('hashchange', () => go(location.hash.slice(1)));
let dragId = null; const bd = $('l-board');
bd.addEventListener('dragstart', (e) => { const c = e.target.closest('[data-drag]'); dragId = c && c.dataset.drag; });
bd.addEventListener('dragover', (e) => { const c = e.target.closest('[data-col]'); $$('.col.over').forEach((x) => x !== c && x.classList.remove('over')); if (c && dragId) { e.preventDefault(); c.classList.add('over'); } });
bd.addEventListener('dragend', () => { dragId = null; $$('.col.over').forEach((x) => x.classList.remove('over')); });
bd.addEventListener('drop', (e) => { const c = e.target.closest('[data-col]'); if (c && dragId) { e.preventDefault(); setStage(leadById(dragId), c.dataset.col); } });

/* ---------- team ---------- */
let ROLE = 'member', ME = '';
async function loadTeam() {
  const own = ROLE === 'owner';
  $('t-list-card').hidden = $('t-add').hidden = !own; $('t-setup').hidden = true;
  if (!own) return;
  try {
    const team = await api.team.list();
    $('t-list').innerHTML = team.map((m) => `<div class="item"><div class="t" style="cursor:default"><b>${esc(m.name || m.email)}</b><span>${esc(m.email)} · ${m.role === 'owner' ? 'Main admin' : 'Team member'}</span></div>${m.email === ME ? '' : `<button class="btn btn-s btn-line" data-tpass="${esc(m.email)}">Set password</button><button class="ib del" data-tdel="${esc(m.email)}" aria-label="Remove ${esc(m.name || m.email)}">${IC.del}</button>`}</div>`).join('');
  } catch (e) {
    $('t-list-card').hidden = $('t-add').hidden = true; $('t-setup').hidden = false;
    $('t-setup').innerHTML = e.setup ? '<b>One setup step is left.</b> In Supabase, open Edge Functions and deploy the function named <b>team</b>. Then reload this page.' : esc(e.message);
  }
}
async function teamDo(btn, fn, done) { btn.disabled = true; try { await fn(); toast(done); return true; } catch (e) { fail('')(e); return false; } finally { btn.disabled = false; } }
$('t-add').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target.elements;
  if (await teamDo(e.submitter || e.target.querySelector('button'), () => api.team.add({ name: f.name.value.trim(), email: f.email.value.trim().toLowerCase(), password: f.password.value }), 'Person added. They can sign in now.')) { e.target.reset(); loadTeam(); }
});
$('t-pass').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target.elements;
  if (f.password.value !== f.again.value) return toast('The two passwords are not the same.', true);
  if (await teamDo(e.target.querySelector('button'), () => api.team.own(f.password.value), 'Password changed')) e.target.reset();
});
$('t-list').addEventListener('click', async (e) => {
  const d = e.target.closest('[data-tdel]'), p = e.target.closest('[data-tpass]');
  if (d && confirm(`Remove ${d.dataset.tdel}? They will not be able to sign in or see anything. The plots, enquiries and notes they added stay.`)) { await teamDo(d, () => api.team.remove({ email: d.dataset.tdel }), 'Person removed'); loadTeam(); }
  if (p) { $('tp').dataset.email = p.dataset.tpass; $('tp-t').textContent = 'Set Password for ' + p.dataset.tpass; $('tp').querySelector('form').reset(); $('tp').showModal(); }
});
$('tp-x').addEventListener('click', () => $('tp').close());
$('tp').querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault(); const v = e.target.elements.password.value;
  if (v.length < 8) return toast('The password needs at least 8 characters.', true);
  if (await teamDo(e.target.querySelector('[type=submit]'), () => api.team.password({ email: $('tp').dataset.email, password: v }), 'Password saved')) $('tp').close();
});

/* ---------- CSV ---------- */
const CSV_COLS = PLOT_COLS.filter((c) => c !== 'photo_url');
function csv(cols, rows) {
  const cell = (v) => { v = String(Array.isArray(v) ? v.join('; ') : v ?? '');
    if (/^[=+\-@\t\r]/.test(v) && !/^[+-]?[\d\s().-]+$/.test(v)) v = "'" + v; // stop text from the public running as an Excel formula
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
}
function download(name, text) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `${name}-${today()}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function parseCsv(text) {
  const out = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch !== '"') cur += ch; else if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); out.push(row); row = []; cur = ''; } else cur += ch; }
  row.push(cur); out.push(row); return out.filter((r) => r.some((c) => c.trim()));
}
$('p-export').addEventListener('click', () => download('skd-plots', csv(CSV_COLS, shownPlots())));
$('l-export').addEventListener('click', () => download('skd-enquiries', csv(['received', 'name', 'phone', 'interest', 'budget', 'stage', 'follow_up', 'assigned_to', 'came_from', 'plot', 'message', 'details'],
  shownLeads().map((l) => ({ ...l, received: when(l.created_at), stage: STAGE[l.status] || l.status, came_from: SOURCE[l.source] || l.source, plot: plotById(l.plot_id) ? plotName(plotById(l.plot_id)) : '', details: Object.entries(l.details).map(([k, v]) => `${k}: ${v}`) })))));
$('p-import').addEventListener('click', () => $('csv-file').click());
$('csv-file').addEventListener('change', async (e) => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const rows = parseCsv((await file.text()).replace(/^\ufeff/, '')), head = (rows[0] || []).map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  if (!head.includes('plot_no') || !head.includes('size')) { toast('The file needs plot_no and size columns. Use Export CSV to get the layout.', true); return; }
  const yes = (v) => /^(1|true|yes|y)$/i.test(v), adds = [], ups = []; let skipped = 0; const have = new Map(PLOTS.map((p) => [plotKey(p), p]));
  for (const r of rows.slice(1)) {
    const o = Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()]).filter(([h]) => CSV_COLS.includes(h)));
    if (!o.plot_no || !(+o.size > 0)) { skipped++; continue; }
    o.size = +o.size;
    if ('price_cr' in o) o.price_cr = +o.price_cr > 0 ? +o.price_cr : null;
    if ('sort' in o) o.sort = +o.sort || 100;
    if ('features' in o) o.features = o.features.split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    ['corner', 'park_facing', 'featured'].forEach((k) => { if (k in o) o[k] = yes(o[k]); });
    if ('published' in o) o.published = o.published === '' || yes(o.published);
    ['status', 'registry', 'project'].forEach((k) => { if (k in o) o[k] = o[k].toLowerCase().replace(/\s+/g, '_'); });
    if (o.project && !/^(yamuna|anandvan)$/.test(o.project)) o.project = /anandvan|dholera/.test(o.project) ? 'anandvan' : 'yamuna';
    if (!o.project) o.project = 'yamuna';
    const old = have.get(plotKey(o));
    if (old) ups.push([old.id, pick(D.norm({ ...old, ...o }), Object.keys(o))]); else { adds.push(o); have.set(plotKey(o), { id: null }); }
  }
  const upd = ups.filter(([id]) => id);
  if (!adds.length && !upd.length) { toast('No plot rows found in that file.', true); return; }
  if (!confirm(`${file.name}: add ${adds.length} new and update ${upd.length} existing plots?${skipped ? ` Rows skipped because the plot number or size is missing: ${skipped}.` : ''}`)) return;
  let n = 0; toast('Importing…');
  for (const o of adds) try { await api.addPlot(o); n++; } catch (err) { console.error(o.plot_no, err); }
  for (const [id, o] of upd) try { await api.patchPlot(id, o); n++; } catch (err) { console.error(o.plot_no, err); }
  toast(`${n} of ${adds.length + upd.length} plots imported`, n < adds.length + upd.length); refresh();
});

/* ---------- start ---------- */
async function enterApp() {
  $('v-login').hidden = true; $('v-app').hidden = false; go(location.hash.slice(1)); await refresh();
  const poll = () => { if (!document.hidden && !pd.open && !ld.open && !(document.activeElement && document.activeElement.matches('select'))) refresh(true); };
  setInterval(poll, 60000); document.addEventListener('visibilitychange', poll);
}
async function boot() {
  if (!D.LIVE) {
    api = demoApi(); ROLE = 'owner'; ME = 'main.admin@example.com'; $('b-demo').hidden = false;
    $('b-reset').addEventListener('click', () => { if (confirm('Reset the demo? Your demo changes in this browser will be lost.')) { api.reset(); location.reload(); } });
    return enterApp();
  }
  $('mode').textContent = 'Live'; $('mode').classList.add('live');
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.121.0');
  const sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey); api = liveApi(sb);
  const login = (msg) => { $('login-err').textContent = msg || ''; $('v-app').hidden = true; $('v-login').hidden = false; };
  const enter = async (session) => {
    const { data: ok, error } = await sb.rpc('is_admin');
    if (error) return login('Could not reach the database. Please try again.');
    if (!ok) { await sb.auth.signOut(); return login('This account is not on the admin list.'); }
    ME = session.user.email.toLowerCase(); ROLE = (await sb.rpc('my_role')).data || 'member'; // before team.sql is run, everyone is a member
    $('who').textContent = session.user.email; $$('[data-signout]').forEach((b) => { b.hidden = false; });
    await enterApp();
    sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { dirty = false; location.reload(); } });
  };
  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault(); $('login-err').textContent = ''; const f = new FormData(e.target), b = e.target.querySelector('button'); b.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({ email: f.get('email').trim(), password: f.get('password') });
    if (error) login(error.status === 400 ? 'Email or password is not right.' : 'Could not sign in: ' + error.message); else await enter(data.session);
    b.disabled = false;
  });
  $$('[data-signout]').forEach((b) => b.addEventListener('click', () => sb.auth.signOut()));
  const { data } = await sb.auth.getSession(); if (data.session) enter(data.session); else login();
}
boot().catch((e) => { fail('Could not start the CRM.')(e); });
