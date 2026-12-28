/* SKD Group CRM: dashboard, plots, enquiries, follow-ups, team. Used only by admin.html.
   Live mode uses Supabase (schema.sql + crm.sql + team.sql). Demo mode keeps everything in this browser. */
import { initBlog, liveBlog, demoBlog } from './admin-blog.js?v=2';
const D = window.SKDPlots, F = D.fmt, cfg = window.SKD_CONFIG || {};
const $ = (id) => document.getElementById(id);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeImg = (u) => (/^(https:\/\/|assets\/|data:image\/)/.test(u || '') ? u : '');

const STAGES = [['new', 'New'], ['contacted', 'Contacted'], ['visit_booked', 'Visit booked'], ['visited', 'Visited'], ['negotiating', 'Negotiating'], ['won', 'Won'], ['lost', 'Lost']];
const STAGE = Object.fromEntries(STAGES);
const STATUS = { available: 'Available', on_hold: 'On hold', sold: 'Sold' };
const SOURCE = { website: 'Website', whatsapp: 'WhatsApp', phone: 'Phone call', walk_in: 'Walk-in', referral: 'Referral', social: 'Social media', other: 'Other' };
const NOTE = { note: 'Note', call: 'Call', whatsapp: 'WhatsApp', visit: 'Visit', stage: 'Stage changed' };
const PLOT_COLS = ['project', 'sector', 'location', 'plot_no', 'size', 'size_unit', 'price_cr', 'status', 'registry', 'corner', 'park_facing', 'facing', 'road', 'features', 'photo_url', 'map_url', 'notes', 'featured', 'published', 'sort'];
const PRIV_COLS = ['owner_name', 'owner_phone', 'cost_cr', 'hold_for', 'hold_until', 'sold_to', 'sold_cr', 'sold_on', 'notes'];
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

/* ---------- icons ---------- */
const PATHS = {
  home: '<rect x="3" y="3" width="7.5" height="9" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5" rx="1.5"/><rect x="13.5" y="12" width="7.5" height="9" rx="1.5"/><rect x="3" y="16" width="7.5" height="5" rx="1.5"/>',
  map: '<path d="m9 4-6 2.5v14L9 18l6 2.5 6-2.5V4l-6 2.5zM9 4v14M15 6.5v14"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 2.5V7M16 2.5V7M9 15.5l2 2 4-4"/>',
  pen: '<path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM8 8.5h8M8 12h8M8 15.5h4"/>', left: '<path d="M15 5l-7 7 7 7"/>', ul: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.1M4 12h.1M4 18h.1" stroke-width="3"/>', ol: '<path d="M10 6h11M10 12h11M10 18h11M3.5 4.5 5 4v4.5M3.5 15.5c2-1.3 3 .4 1.8 1.6L3.5 19H6"/>',
  quote: '<path d="M10 7H5v6h5zM10 13c0 2-1.5 4-4 4.5M20 7h-5v6h5zM20 13c0 2-1.5 4-4 4.5"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.7c.8.7 1.3 1.4 1.3 2.3h5c0-.9.5-1.6 1.3-2.3A6 6 0 0 0 12 3z"/>', photo: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="10" r="1.7"/><path d="m4 18 5.5-5 4 3.5 3-2.5 4.5 4"/>', play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 9v6l5-3z"/>', line: '<path d="M4 12h16M7 6h10M7 18h10" /> ', fwd: '<path d="m15 5 5 5-5 5M20 10H9a5 5 0 0 0 0 10h3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>',
  updown: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/>', desk: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16v4"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 18 5.5-5 3.5 3 3-2.5 4.5 4"/>', back: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>', file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.1M3.5 12h.1M3.5 18h.1"/>', grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="11" rx="1.5"/><rect x="16" y="4" width="5" height="7" rx="1.5"/>',
  down: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16"/>', up: '<path d="M12 16V5M7.5 9 12 4.5 16.5 9M4 20h16"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  dots: '<path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="3"/>', lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  wa: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', dup: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  del: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', key: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16 7l3 3"/>', out: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 16l4-4-4-4M19 12H9"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8.5 9h7"/>',
  visit: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', stage: '<path d="M5 12h14M13 6l6 6-6 6"/>', rupee: '<path d="M7 4h10M7 8.5h10M7 13h3.5a4.5 4.5 0 0 0 0-9M7 13l7.5 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', copy: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17"/>',
};
const ic = (n) => `<svg class="i${n === 'wa' ? ' fl' : ''}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n] || ''}</svg>`;
$$('[data-i]').forEach((e) => { e.outerHTML = ic(e.dataset.i); });

/* ---------- small helpers ---------- */
function toast(msg, bad) {
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
  ($$('dialog[open]').pop() || document.body).appendChild(t);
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
    async activity() { return [db.hist.slice(0, 8), db.notes.slice(-8).reverse()]; },
    async history(id) { return db.hist.filter((h) => h.plot_id === id); },
    async upload(file) { const b = await compress(file, 1100, 'image/jpeg', 0.78); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); },
    async addLead(l) { const row = { details: {}, ...l, id: ++db.seq, created_at: new Date().toISOString() }; db.leads.push(row); save(); return row; },
    async patchLead(id, x) { Object.assign(db.leads.find((l) => l.id === id), x); save(); },
    async delLead(id) { db.leads = db.leads.filter((l) => l.id !== id); db.notes = db.notes.filter((n) => n.lead_id !== id); save(); },
    async notes(id) { return db.notes.filter((n) => n.lead_id === id).sort((a, b) => b.id - a.id); },
    async addNote(lead_id, kind, body) { db.notes.push({ id: ++db.seq, lead_id, kind, body, author: 'demo', created_at: new Date().toISOString() }); save(); },
    team: { list: async () => db.team || (db.team = [{ email: 'main.admin@example.com', name: 'Main admin', role: 'owner' }]),
      add: async (x) => { if (db.team.some((m) => m.email === x.email)) throw new Error('This person is already on the team.'); db.team.push({ email: x.email, name: x.name, role: 'member', created_at: new Date().toISOString() }); save(); },
      remove: async (x) => { db.team = db.team.filter((m) => m.email !== x.email); save(); }, password: async () => {}, own: async () => {} },
    cms: {
      async load() { let r = []; try { r = JSON.parse(localStorage.getItem('skd-cms-demo')) || []; } catch (e) { /* empty */ } return { rows: r, hist: db.web || [] }; },
      async save(ups, dels) { let r = (await this.load()).rows; db.web = db.web || [];
        [...ups, ...dels.map((d) => ({ ...d, value: null }))].forEach((u) => { const o = r.find((x) => x.page === u.page && x.key === u.key); db.web.unshift({ id: ++db.seq, page: u.page, key: u.key, original: u.original, old_value: o ? o.value : null, new_value: u.value, author: 'demo', created_at: new Date().toISOString() }); r = r.filter((x) => x !== o); if (u.value !== null) r.push(u); });
        db.web = db.web.slice(0, 40); localStorage.setItem('skd-cms-demo', JSON.stringify(r)); save(); },
      async upload(file) { const b = await compress(file, 1000, 'image/jpeg', 0.75); return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); },
    },
    blog: demoBlog(),
    reset() { localStorage.removeItem('skd-blog-demo'); localStorage.removeItem(KEY); localStorage.removeItem(D.KEY); },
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
    async activity() { const last = (t) => sb.from(t).select('*').order('id', { ascending: false }).limit(8); return (await Promise.all([last('plot_history'), last('lead_notes')])).map(ok); },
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
      return data.team || true;
    }]).concat([['own', async (password) => ok(await sb.auth.updateUser({ password }))]])),
    cms: {
      async load() {
        const [rows, hist] = await Promise.all([sb.from('site_content').select('*').order('page', { ascending: true }).limit(1000), sb.from('site_history').select('*').order('id', { ascending: false }).limit(30)]);
        if (rows.error && /PGRST205|42P01/.test(rows.error.code)) return null; // cms.sql has not been run yet
        return { rows: ok(rows), hist: ok(hist) };
      },
      async save(ups, dels) {
        if (ups.length) { const r = ok(await sb.from('site_content').upsert(ups, { onConflict: 'page,key' }).select('key')); if (r.length !== ups.length) throw new Error('Please sign in again.'); }
        for (const d of dels) ok(await sb.from('site_content').delete().eq('page', d.page).eq('key', d.key));
      },
      async upload(file) {
        const blob = await compress(file, 2000), ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg', path = `${today()}/${crypto.randomUUID()}.${ext}`;
        ok(await sb.storage.from('site-photos').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }));
        return sb.storage.from('site-photos').getPublicUrl(path).data.publicUrl;
      },
    },
    blog: liveBlog(sb),
    async addNote(lead_id, kind, body) { ok(await sb.from('lead_notes').insert({ lead_id, kind, body })); },
  };
}

/* ---------- state ---------- */
let api, PLOTS = [], LEADS = [], PRIV = {}, ACT = [[], []], TEAM = [], READY = false, LOADED = false, lastTop = null, seen = '', view = 'dashboard', ROLE = 'member', ME = '';
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem('skd-crm-' + k); localStorage.setItem('skd-crm-' + k, v); } catch (e) { /* private window */ } return null; };
let pTab = '', lTab = '', pLay = pref('plots') || 'table', lLay = pref('leads') || 'list';
const sel = new Set(), phone = matchMedia('(max-width:860px)');
const plotById = (id) => PLOTS.find((p) => p.id === id);
const leadById = (id) => LEADS.find((l) => String(l.id) === String(id));
const open = (l) => l.status !== 'won' && l.status !== 'lost' && l.status !== 'closed';
const needSetup = () => { if (READY) return false; toast('Run crm.sql in Supabase first. See the note at the top.', true); return true; };
const byText = (a, b) => a.localeCompare(b, 'en', { numeric: true });

async function refresh(quiet) {
  let r;
  try { r = await api.load(); } catch (e) { if (!quiet) fail('Could not load data.')(e); return; }
  const act = r.ready ? await api.activity().catch((e) => { console.error(e); return ACT; }) : ACT;
  const now = JSON.stringify([today(), r, act]), busyNow = pop || $$('dialog[open]').length;
  if (quiet && (now === seen || busyNow)) return; // nothing new, or someone is in the middle of something: leave the page alone
  seen = now; ACT = act;
  PLOTS = D.sortList(r.plots); PRIV = Object.fromEntries(r.priv.map((x) => [x.plot_id, x])); READY = r.ready;
  LEADS = r.leads.map((l) => ({ ...l, status: l.status || 'new', source: l.source || 'website', details: l.details && typeof l.details === 'object' ? l.details : {} }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const top = Math.max(0, ...LEADS.map((l) => +l.id || 0));
  if (lastTop !== null && top > lastTop && quiet) toast('New enquiry received');
  lastTop = top; LOADED = true;
  [...sel].forEach((id) => plotById(id) || sel.delete(id));
  $('b-setup').hidden = READY;
  const y = scrollY; render(); if (quiet && scrollY !== y) scrollTo(0, y);
}
function render() { if (!LOADED) return; fillFilters(); renderDash(); renderPlots(); renderLeads(); renderFollow(); }

function go(v) {
  if (!['dashboard', 'plots', 'enquiries', 'followups', 'blog', 'website', 'team'].includes(v) || ((v === 'team' || v === 'website') && ROLE !== 'owner')) v = 'dashboard';
  view = v;
  $$('[data-view]').forEach((s) => { s.hidden = s.dataset.view !== v; });
  $$('.nav [data-go]').forEach((b) => (b.dataset.go === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (v === 'team') loadTeam();
  if (v === 'website') openWeb();
  if (v === 'blog') BLOG.open();
  if (location.hash.slice(1) !== v) history.pushState(null, '', '#' + v);
  $('bulk').hidden = v !== 'plots' || !sel.size;
  window.scrollTo(0, 0);
}
function options(el, first, pairs) { const v = el.value; el.innerHTML = `<option value="">${first}</option>` + pairs.map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(''); el.value = pairs.some(([a]) => a === v) ? v : ''; }
function fillFilters() {
  const uniq = (a) => [...new Set(a.filter(Boolean))].sort(byText);
  options($('p-sector'), 'All sectors', uniq(PLOTS.map((p) => p.sector)).map((s) => [s, 'Sector ' + s.replace(/^sector\s+/i, '')]));
  const people = uniq(LEADS.map((l) => l.assigned_to));
  options($('l-who'), 'Everyone', people.map((s) => [s, s]).concat([['-', 'Not assigned']]));
  options($('l-src'), 'All sources', uniq(LEADS.map((l) => l.source)).map((s) => [s, SOURCE[s] || s]));
  $('people').innerHTML = uniq(people.concat(TEAM.map((m) => m.name))).map((p) => `<option>${esc(p)}</option>`).join('');
}

/* ---------- shared pieces ---------- */
const initials = (n) => { const w = String(n || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
const ava = (n) => `<span class="ava">${esc(initials(n))}</span>`;
const contactBtns = (l) => (intl(l.phone).length < 8 ? '' : `<a class="ib" href="tel:+${intl(l.phone)}" aria-label="Call ${esc(l.name)}">${ic('call')}</a><a class="ib wa" href="${esc(waTo(l.phone))}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(l.name)}">${ic('wa')}</a>`);
const empty = (icon, title, text, btn = '') => `<div class="empty">${ic(icon)}<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}${btn}</div>`;
const chip = (s) => `<span class="chip ${esc(s)}">${esc(STAGE[s] || STATUS[s] || s)}</span>`;
const lateOf = (l) => open(l) && l.follow_up && l.follow_up < today();
const leadRow = (l, sub, right = '') => `<div class="row">${ava(l.name)}<button type="button" class="t" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span class="sub${lateOf(l) ? ' late' : ''}">${esc(sub)}</span></button>${right}</div>`;
function tile(p, cls = 'ph') {
  const u = safeImg(p.photo_url);
  return u ? `<img class="${cls}" src="${esc(u)}" alt="" loading="lazy">` : `<span class="${cls}${p.project === 'anandvan' ? ' dh' : ''}">${esc(String(p.sector || (p.project === 'anandvan' ? 'AV' : 'YE')).replace(/^sector\s+/i, '').slice(0, 4))}</span>`;
}
const priceOf = (p) => F.price(p);
function tabs(el, items, on, set) {
  el.innerHTML = items.map(([k, label, n]) => `<button type="button" role="tab" data-k="${esc(k)}" aria-selected="${k === on}">${esc(label)}<span>${n}</span></button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { set(b.dataset.k); el.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
}

/* menus */
let pop = null, popFrom = null;
function closePop(back) { if (!pop) return; pop.remove(); pop = null; if (back && popFrom) popFrom.focus(); popFrom = null; }
function menu(btn, items) { // items: [icon, label, fn | href, 'red'] or null for a line
  if (popFrom === btn) return closePop();
  closePop();
  pop = document.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'menu'); popFrom = btn;
  items.filter((x) => x !== false).forEach((x) => {
    if (!x) { pop.append(document.createElement('hr')); return; }
    const el = document.createElement(typeof x[2] === 'string' ? 'a' : 'button');
    el.innerHTML = ic(x[0]) + esc(x[1]); el.setAttribute('role', 'menuitem'); if (x[3]) el.className = x[3];
    if (typeof x[2] === 'string') { el.href = x[2]; el.target = '_blank'; el.rel = 'noopener'; el.addEventListener('click', () => closePop()); } else { el.type = 'button'; el.addEventListener('click', () => { closePop(); x[2](); }); }
    pop.append(el);
  });
  (btn.closest('dialog') || document.body).append(pop);
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  pop.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
  pop.querySelector('button,a').focus({ preventScroll: true });
}
document.addEventListener('pointerdown', (e) => { if (pop && !pop.contains(e.target) && !popFrom.contains(e.target)) closePop(); }, true);
document.addEventListener('keydown', (e) => {
  if (!pop) return;
  if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); closePop(true); }
  if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const a = $$('button,a', pop); a[(a.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length].focus(); }
}, true);
addEventListener('scroll', (e) => { if (pop && !pop.contains(e.target)) closePop(); }, true);

/* yes or no */
function ask(title, text, yes, danger) {
  return new Promise((done) => {
    const d = $('ask'), y = $('ask-y'), end = (v) => { y.onclick = $('ask-n').onclick = d.oncancel = null; d.close(); done(v); };
    $('ask-t').textContent = title; $('ask-p').textContent = text; y.textContent = yes; y.className = 'b ' + (danger ? 'dan' : 'pri');
    y.onclick = () => end(true); $('ask-n').onclick = () => end(false); d.oncancel = (e) => { e.preventDefault(); end(false); };
    d.showModal(); (danger ? $('ask-n') : y).focus();
  });
}
/* small form */
function form({ title, text = '', fields, yes, run }) {
  const d = $('fm'), f = $('fm-f');
  $('fm-t').textContent = title; $('fm-p').textContent = text; $('fm-p').hidden = !text; $('fm-e').textContent = ''; $('fm-y').textContent = yes;
  $('fm-b').innerHTML = fields.map(([name, label, type, more = '']) => `<label class="f${type === 'password' ? ' pw' : ''}"><span>${esc(label)}</span><input name="${name}" type="${type}" ${more}>${type === 'password' ? `<button type="button" class="ib" data-eye aria-label="Show password">${ic('eye')}</button>` : ''}</label>`).join('');
  f.onsubmit = async (e) => {
    e.preventDefault(); const y = $('fm-y'); if (y.disabled) return;
    const v = Object.fromEntries(new FormData(f)); $('fm-e').textContent = ''; y.disabled = true; y.textContent = 'Saving…';
    try { const msg = await run(v); d.close(); toast(msg); } catch (err) { $('fm-e').textContent = err.message || 'Something went wrong.'; }
    y.disabled = false; y.textContent = yes;
  };
  $('fm-n').onclick = () => d.close();
  d.showModal(); $('fm-b').querySelector('input').focus();
}

/* ---------- dashboard ---------- */
function histText(h) {
  if (h.field === 'added') return 'Plot added';
  if (h.field === 'published') return h.new_value === 'true' ? 'Shown on website' : 'Hidden from website';
  if (h.field === 'price') return `Price: ${crore(h.old_value) || 'on request'} to ${crore(h.new_value) || 'on request'}`;
  return `Status: ${STATUS[h.old_value] || h.old_value} to ${STATUS[h.new_value] || h.new_value}`;
}
const HI = { status: 'stage', price: 'rupee', added: 'plus', published: 'eye' };
const who = (a) => { if (!a) return ''; const m = TEAM.find((t) => t.email === a); return (m && m.name) || (a === ME ? 'You' : a.split('@')[0]); };
const logLi = (icon, html, meta) => `<li><span class="d">${ic(icon)}</span><p>${html}</p><small>${esc(meta.filter(Boolean).join(' · '))}</small></li>`;

function renderDash() {
  const t = today(), fresh = LEADS.filter((l) => l.status === 'new'), dated = LEADS.filter((l) => open(l) && l.follow_up).sort((a, b) => a.follow_up.localeCompare(b.follow_up));
  const due = dated.filter((l) => l.follow_up <= t), late = due.filter((l) => l.follow_up < t);
  const n = { available: 0, on_hold: 0, sold: 0 }; PLOTS.forEach((p) => { n[p.status]++; });
  const av = PLOTS.filter((p) => p.status === 'available'), onReq = av.filter((p) => p.price_cr === null).length;
  const wk = LEADS.filter((l) => Date.now() - new Date(l.created_at) < 7 * 864e5).length;
  $('d-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const k = (label, icon, v, sub, to, red) => `<button type="button" class="card kpi" data-kpi="${to}"><span class="l">${label}${ic(icon)}</span><b class="num">${v}</b><span class="s${red ? ' late' : ''}">${esc(sub)}</span></button>`;
  $('kpis').innerHTML = k('New enquiries', 'chat', fresh.length, `${wk} received in the last 7 days`, 'enquiries:new') + k('Follow-ups due', 'cal', due.length, late.length ? `${late.length} overdue` : 'None overdue', 'followups', late.length)
    + k('Plots available', 'map', n.available, `${n.on_hold} on hold, ${n.sold} sold`, 'plots:available') + k('Value available', 'rupee', crore(av.reduce((s, p) => s + (p.price_cr || 0), 0)), onReq ? `${onReq} more on request` : 'At listed prices', 'plots:available');
  $('n-new').hidden = !fresh.length; $('n-new').textContent = fresh.length; $('n-due').hidden = !due.length; $('n-due').textContent = due.length;
  document.title = (fresh.length ? `(${fresh.length}) ` : '') + 'CRM · SKD Group';

  const days = Array.from({ length: 30 }, (_, i) => inDays(i - 29)), per = Object.fromEntries(days.map((d) => [d, 0]));
  LEADS.forEach((l) => { const d = iso(new Date(l.created_at)); if (d in per) per[d]++; });
  const total = days.reduce((s, d) => s + per[d], 0), max = Math.max(...Object.values(per)), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => max / s <= 4) || Math.ceil(max / 4), top = Math.max(step * 2, Math.ceil(max / step) * step);
  $('d-ct').textContent = `${total} in total`;
  $('d-chart').innerHTML = total ? `<div class="cols" role="img" aria-label="${esc(`${total} enquiries in the last 30 days. Busiest day: ${day(days.find((d) => per[d] === max))}, ${max}.`)}">`
    + Array.from({ length: top / step }, (_, i) => (i + 1) * step).map((v) => `<div class="gl" style="bottom:${v / top * 100}%"><i>${v}</i></div>`).join('')
    + days.map((d) => `<div class="c" data-tip="${esc(`${day(d)}: ${per[d]} ${per[d] === 1 ? 'enquiry' : 'enquiries'}`)}">${per[d] ? `<u style="height:${per[d] / top * 100}%"></u>` : ''}</div>`).join('') + `</div><div class="xl">${[0, 10, 20, 29].map((i) => `<span>${day(days[i])}</span>`).join('')}</div>`
    : empty('chat', 'No enquiries in the last 30 days', 'Forms sent on the website show up here.');

  const c = {}; LEADS.forEach((l) => { c[l.status] = (c[l.status] || 0) + 1; }); const mx = Math.max(1, ...STAGES.map(([s]) => c[s] || 0));
  $('d-pipe').innerHTML = STAGES.map(([s, name]) => `<button type="button" data-kpi="enquiries:${s}"><span class="sub">${name}</span><span class="tr"><u style="width:${(c[s] || 0) / mx * 100}%"></u></span><b class="num">${c[s] || 0}</b></button>`).join('');
  $('d-due').innerHTML = dated.slice(0, 5).map((l) => leadRow(l, `${lateOf(l) ? 'Overdue since ' : ''}${day(l.follow_up)} · ${STAGE[l.status] || l.status}`, contactBtns(l))).join('') || empty('cal', 'No follow-ups planned', 'Open an enquiry and set a date to see it here.');
  $('d-new').innerHTML = LEADS.slice(0, 5).map((l) => leadRow({ ...l, follow_up: null }, `${when(l.created_at)} · ${l.interest || SOURCE[l.source] || ''}`, chip(l.status))).join('') || empty('chat', 'No enquiries yet', 'Forms sent on the website show up here.');

  const g = {};
  PLOTS.forEach((p) => { const r = g[F.place(p)] = g[F.place(p)] || { available: 0, on_hold: 0, sold: 0, v: 0 }; r[p.status]++; if (p.status === 'available') r.v += p.price_cr || 0; });
  const names = Object.keys(g).sort(byText), big = Math.max(1, ...names.map((x) => g[x].available + g[x].on_hold + g[x].sold)), CL = { available: 'var(--av)', on_hold: 'var(--hold)', sold: 'var(--sold)' };
  $('d-inv').innerHTML = `<thead><tr><th>Location</th><th class="dk">Plots</th><th class="r">Available</th><th class="r">On hold</th><th class="r">Sold</th><th class="r dk">Value available</th></tr></thead><tbody>${names.map((x) => `<tr><td><b style="font-weight:600">${esc(x)}</b></td><td class="dk"><div class="stk" style="width:${Math.max(8, (g[x].available + g[x].on_hold + g[x].sold) / big * 100)}%;min-width:0">${Object.keys(CL).filter((s) => g[x][s]).map((s) => `<i style="flex:${g[x][s]};background:${CL[s]}" data-tip="${STATUS[s]}: ${g[x][s]}"></i>`).join('')}</div></td><td class="r num">${g[x].available}</td><td class="r num">${g[x].on_hold}</td><td class="r num">${g[x].sold}</td><td class="r num dk">${g[x].v ? crore(g[x].v) : '<span class="sub">None</span>'}</td></tr>`).join('')}</tbody>`;

  const act = ACT[0].map((h) => { const p = plotById(h.plot_id); return p && { at: h.created_at, icon: HI[h.field], html: `<button type="button" class="tl" data-plot="${esc(p.id)}"><b>${esc(plotName(p))}</b></button>${esc(histText(h))}`, by: h.author }; })
    .concat(ACT[1].map((r) => { const l = leadById(r.lead_id); return l && { at: r.created_at, icon: r.kind, html: `<button type="button" class="tl" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b></button>${esc(r.body.length > 90 ? r.body.slice(0, 90) + '…' : r.body)}`, by: r.author }; }))
    .filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 6);
  $('d-act').innerHTML = act.map((a) => logLi(a.icon, a.html, [when(a.at), who(a.by)])).join('') || `<li style="padding:0">${empty('clock', 'Nothing yet', 'Price changes, calls and notes are listed here.')}</li>`;
}
document.addEventListener('pointermove', (e) => {
  const c = e.target.closest && e.target.closest('[data-tip]'), tip = $('tip'); tip.hidden = !c; if (!c) return;
  const r = c.getBoundingClientRect(), u = c.querySelector('u'); tip.textContent = c.dataset.tip;
  tip.style.left = Math.max(80, Math.min(innerWidth - 80, r.left + r.width / 2)) + 'px'; tip.style.top = (u ? u.getBoundingClientRect().top : c.tagName === 'I' ? r.top : r.bottom - 4) + 'px';
});

/* ---------- plots ---------- */
const choice = (cls, attr, id, map, v, label) => `<select class="chip ${esc(cls)}" ${attr}="${esc(id)}" aria-label="${esc(label)}">${(map.some(([a]) => a === v) ? map : [[v, v], ...map]).map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const statusSel = (p) => choice(p.status, 'data-status', p.id, Object.entries(STATUS), p.status, 'Status of ' + F.title(p));
const pubSw = (p) => `<label class="sw"><input type="checkbox" role="switch" data-pub="${esc(p.id)}"${p.published ? ' checked' : ''} aria-label="Show ${esc(F.title(p))} on website"><span></span></label>`;
const ckBox = (p) => `<input type="checkbox" class="ck" data-sel="${esc(p.id)}"${sel.has(p.id) ? ' checked' : ''} aria-label="Select ${esc(F.title(p))}">`;
const inTab = (p, t) => !t || (t === 'hidden' ? !p.published : p.status === t);
function matchPlots() {
  const q = $('p-q').value.trim().toLowerCase(), pr = $('p-project').value, se = $('p-sector').value;
  return PLOTS.filter((p) => { const x = PRIV[p.id] || {};
    return (!pr || p.project === pr) && (!se || p.sector === se) &&
      (!q || [F.title(p), F.place(p), F.tags(p).join(' '), p.notes, x.owner_name, x.owner_phone, x.hold_for, x.sold_to, x.notes].join(' ').toLowerCase().includes(q)); });
}
function shownPlots() {
  const so = $('p-sort').value, rows = matchPlots().filter((p) => inTab(p, pTab)), price = (p, none) => (p.price_cr === null ? none : p.price_cr);
  if (so === 'updated') rows.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  if (so === 'low') rows.sort((a, b) => price(a, 1e9) - price(b, 1e9));
  if (so === 'high') rows.sort((a, b) => price(b, -1) - price(a, -1));
  if (so === 'size') rows.sort((a, b) => F.sqm(b) - F.sqm(a));
  return rows;
}
const plotMenu = (p, btn) => menu(btn, [['edit', 'Edit details', () => openPlot(p)], ['dup', 'Make a copy', () => openPlot(p, true)], p.published && p.status !== 'sold' && ['ext', 'See on website', F.link(p)], ['copy', 'Copy details', () => copyText(plotText(p))], null, ['del', 'Delete plot', () => delPlot(p), 'red']]);
function renderPlots() {
  const m = matchPlots(), rows = shownPlots(), body = $('p-body'), leads = {};
  LEADS.forEach((l) => { if (l.plot_id && open(l)) leads[l.plot_id] = (leads[l.plot_id] || 0) + 1; });
  tabs($('p-tabs'), [['', 'All'], ['available', 'Available'], ['on_hold', 'On hold'], ['sold', 'Sold'], ['hidden', 'Hidden']].map(([k, l]) => [k, l, m.filter((p) => inTab(p, k)).length]), pTab, (k) => { pTab = k; renderPlots(); });
  $$('[data-play]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.play === pLay));
  const holdNote = (p) => { const x = PRIV[p.id] || {}; return p.status === 'on_hold' && (x.hold_for || x.hold_until) ? `<span class="sub hn${x.hold_until && x.hold_until < today() ? ' late' : ''}">${esc([x.hold_for, x.hold_until && (x.hold_until < today() ? 'ended ' : 'until ') + day(x.hold_until).replace(/^[TY]/, (s) => s.toLowerCase())].filter(Boolean).join(', '))}</span>` : ''; };
  const dots = (p) => `<button type="button" class="ib" data-pmenu="${esc(p.id)}" aria-label="More for ${esc(F.title(p))}">${ic('dots')}</button>`;
  if (!rows.length) body.innerHTML = `<div class="card">${PLOTS.length ? empty('search', 'No plots match', 'Try another tab or clear the search.', '<button type="button" class="b sec sm" data-clear="p">Clear filters</button>') : empty('map', 'No plots yet', 'Add your first plot and it goes on the website.', '<button type="button" class="b pri sm" data-add-plot>Add plot</button>')}</div>`;
  else if (phone.matches) body.innerHTML = `<div class="card">${rows.map((p) => `<div class="li${p.published ? '' : ' off'}"><div style="padding-top:11px">${ckBox(p)}</div>${tile(p)}<div class="t"><button type="button" class="tl" data-plot="${esc(p.id)}"><b>${esc(F.title(p))}${p.featured ? ' ★' : ''}</b><span class="sub">${esc(F.place(p))} · ${esc(F.sizeMain(p))}</span></button><div class="m"><b>${esc(priceOf(p))}</b><span class="sp"></span>${statusSel(p)}${pubSw(p)}</div>${holdNote(p)}</div>${dots(p)}</div>`).join('')}</div>`;
  else if (pLay === 'grid') body.innerHTML = `<div class="gr">${rows.map((p) => { const u = safeImg(p.photo_url); return `<div class="card pc${p.published ? '' : ' off'}"><button type="button" class="im${p.project === 'anandvan' ? ' dh' : ''}" data-plot="${esc(p.id)}" aria-label="Open ${esc(F.title(p))}">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : esc(p.sector ? 'Sector ' + p.sector.replace(/^sector\s+/i, '') : 'SKD Anandvan')}</button><div class="g-b"><div class="l1"><span>${esc(F.title(p))}${p.featured ? ' ★' : ''}</span><span class="num">${esc(priceOf(p))}</span></div><span class="sub">${esc(F.place(p))} · ${esc(F.sizeMain(p))}</span>${holdNote(p)}</div><div class="l3">${statusSel(p)}<span style="display:flex;align-items:center;gap:6px">${pubSw(p)}${dots(p)}</span></div></div>`; }).join('')}</div>`;
  else body.innerHTML = `<div class="card tw"><table><thead><tr><th style="width:40px"><input type="checkbox" class="ck" id="p-all" aria-label="Select all"${rows.every((p) => sel.has(p.id)) ? ' checked' : ''}></th><th>Plot</th><th>Size</th><th class="r">Price</th><th>Status</th><th class="hx">Registry</th><th class="hx">Enquiries</th><th>On website</th><th></th></tr></thead><tbody>${rows.map((p) => `<tr data-r data-plot="${esc(p.id)}" class="${p.published ? '' : 'off'}"><td>${ckBox(p)}</td><td><div class="ent">${tile(p)}<div><button type="button" class="tl" data-plot="${esc(p.id)}"><b>${esc(F.title(p))}${p.featured ? ' <span title="Featured">★</span>' : ''}</b></button><span class="sub">${esc(F.place(p))}</span></div></div></td>
    <td class="num">${esc(F.sizeMain(p))}<span class="sub">${esc(F.sizeAlt(p))}</span></td><td class="r num"><b>${esc(priceOf(p))}</b></td><td>${statusSel(p)}${holdNote(p)}</td>
    <td class="hx">${p.registry ? (p.registry === 'registered' ? 'Registered' : 'Unregistered') : '<span class="sub">Not shown</span>'}</td><td class="hx num">${leads[p.id] || '<span class="sub">0</span>'}</td><td>${pubSw(p)}</td><td><div class="acts">${dots(p)}</div></td></tr>`).join('')}</tbody></table></div>`;
  $('bulk').hidden = view !== 'plots' || !sel.size; $('bulk-n').textContent = `${sel.size} selected`;
}

/* ---------- enquiries ---------- */
const stageSel = (l) => choice(l.status, 'data-stage', l.id, STAGES, l.status, 'Stage of ' + l.name);
const fu = (l) => (l.follow_up ? `<span class="${lateOf(l) ? 'late' : ''}">${esc(day(l.follow_up))}</span>` : '');
function matchLeads() {
  const q = $('l-q').value.trim().toLowerCase(), w = $('l-who').value, s = $('l-src').value, qd = digits(q);
  return LEADS.filter((l) => (!s || l.source === s) && (!w || (w === '-' ? !l.assigned_to : l.assigned_to === w)) &&
    (!q || [l.name, l.interest, l.message, l.budget, ...Object.values(l.details)].join(' ').toLowerCase().includes(q) || (qd.length > 3 && digits(l.phone).includes(qd))));
}
const shownLeads = () => matchLeads().filter((l) => !lTab || lLay === 'board' || l.status === lTab);
const leadMenu = (l, btn) => menu(btn, [['edit', 'Open', () => openLead(l)], ['copy', 'Copy phone number', () => copyText(l.phone)], null, ['del', 'Delete enquiry', () => delLead(l), 'red']]);
function renderLeads() {
  const m = matchLeads(), rows = shownLeads(), body = $('l-body'), count = {};
  LEADS.forEach((l) => { const k = phoneKey(l.phone); count[k] = (count[k] || 0) + 1; });
  const rep = (l) => (count[phoneKey(l.phone)] > 1 ? ` · ${count[phoneKey(l.phone)]} enquiries` : ''), wants = (l) => { const p = plotById(l.plot_id); return p ? plotName(p) : l.interest || 'Not decided'; };
  $('l-tabs').hidden = lLay === 'board';
  tabs($('l-tabs'), [['', 'All', m.length], ...STAGES.map(([s, n]) => [s, n, m.filter((l) => l.status === s).length])], lTab, (k) => { lTab = k; renderLeads(); });
  $$('[data-llay]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.llay === lLay));
  if (!LEADS.length || (!rows.length && lLay !== 'board')) { body.innerHTML = `<div class="card">${LEADS.length ? empty('search', 'No enquiries match', 'Try another tab or clear the search.', '<button type="button" class="b sec sm" data-clear="l">Clear filters</button>') : empty('chat', 'No enquiries yet', 'Forms sent on the website show up here by themselves.', '<button type="button" class="b pri sm" data-add-lead>Add enquiry</button>')}</div>`; return; }
  if (lLay === 'board') {
    const at = body.querySelector('.board')?.scrollLeft || 0, cols = STAGES.concat([...new Set(rows.map((l) => l.status))].filter((s) => !STAGE[s]).map((s) => [s, s]));
    body.innerHTML = `<div class="board">${cols.map(([s, name]) => { const c = rows.filter((l) => l.status === s), v = c.reduce((a, l) => a + ((plotById(l.plot_id) || {}).price_cr || 0), 0);
      return `<div class="col" data-col="${esc(s)}"><h2>${esc(name)}<span>${c.length}</span>${v ? `<em class="num">${crore(v)}</em>` : ''}</h2>${c.map((l) => `<div class="card lc" draggable="true" data-drag="${esc(l.id)}"><button type="button" class="tl" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span class="sub">${esc(wants(l))}</span></button><div class="lcf"><span class="sub">${l.follow_up ? 'Follow up ' + fu(l) : esc(day(iso(new Date(l.created_at))))}</span>${contactBtns(l)}</div></div>`).join('')}</div>`; }).join('')}</div>`;
    body.firstChild.scrollLeft = at; return;
  }
  const dots = (l) => `<button type="button" class="ib" data-lmenu="${esc(l.id)}" aria-label="More for ${esc(l.name)}">${ic('dots')}</button>`;
  if (phone.matches) body.innerHTML = `<div class="card">${rows.map((l) => `<div class="li">${ava(l.name)}<div class="t"><button type="button" class="tl" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b><span class="sub">${esc(wants(l))}</span><span class="sub" style="display:block">${esc(when(l.created_at))}${esc(rep(l))}</span></button><div class="m">${stageSel(l)}<span class="sub sp">${fu(l)}</span>${contactBtns(l)}</div></div>${dots(l)}</div>`).join('')}</div>`;
  else body.innerHTML = `<div class="card tw"><table><thead><tr><th>Customer</th><th>Wants</th><th>Stage</th><th>Follow-up</th><th class="hx">Assigned to</th><th class="hx">Received</th><th></th></tr></thead><tbody>${rows.map((l) => `<tr data-r data-lead="${esc(l.id)}"><td><div class="ent">${ava(l.name)}<div><button type="button" class="tl" data-lead="${esc(l.id)}"><b>${esc(l.name)}</b></button><span class="sub num">${esc(l.phone + rep(l))}</span></div></div></td>
    <td>${esc(wants(l))}<span class="sub">${esc([SOURCE[l.source] || l.source, l.budget].filter(Boolean).join(' · '))}</span></td><td>${stageSel(l)}</td><td>${fu(l) || '<span class="sub">Not set</span>'}</td><td class="hx">${esc(l.assigned_to || '') || '<span class="sub">Nobody</span>'}</td><td class="hx num">${esc(when(l.created_at))}</td><td><div class="acts">${contactBtns(l)}${dots(l)}</div></td></tr>`).join('')}</tbody></table></div>`;
}
async function setStage(l, to, plotIdNow) {
  if (!l || l.status === to) return;
  const from = l.status, pid = plotIdNow === undefined ? l.plot_id : plotIdNow;
  try {
    await api.patchLead(l.id, { status: to, ...(plotIdNow !== undefined && { plot_id: plotIdNow }) });
    if (READY) await api.addNote(l.id, 'stage', `${STAGE[from] || from} to ${STAGE[to] || to}`);
    toast(`${l.name}: ${STAGE[to] || to}`);
    const p = plotById(pid);
    if (to === 'won' && p && p.status !== 'sold' && await ask('Mark the plot as sold too?', `${plotName(p)} will show as sold and come off the website. ${l.name} is saved as the buyer.`, 'Mark as sold')) {
      await api.patchPlot(p.id, { status: 'sold' });
      if (READY) await api.savePriv(p.id, { ...pick(PRIV[p.id] || {}, PRIV_COLS), sold_to: l.name, sold_on: today() });
    }
  } catch (e) { fail('Could not save.')(e); }
  await refresh();
}

/* ---------- follow-ups ---------- */
function renderFollow() {
  const t = today(), wk = inDays(7), all = LEADS.filter((l) => open(l) && l.follow_up).sort((a, b) => a.follow_up.localeCompare(b.follow_up));
  const groups = [['Overdue', (d) => d < t], ['Today', (d) => d === t], ['Next 7 Days', (d) => d > t && d <= wk], ['Later', (d) => d > wk]].map(([n, fn]) => [n, all.filter((l) => fn(l.follow_up))]).filter(([, r]) => r.length);
  const hold = PLOTS.filter((p) => p.status === 'on_hold').sort((a, b) => String((PRIV[a.id] || {}).hold_until || '9').localeCompare(String((PRIV[b.id] || {}).hold_until || '9')));
  $('f-body').innerHTML = (groups.map(([n, rows]) => `<div class="fg"><h2>${n}<span>${rows.length}</span></h2><div class="card rows">${rows.map((l) => { const p = plotById(l.plot_id);
    return leadRow(l, [day(l.follow_up), STAGE[l.status] || l.status, p ? plotName(p) : l.interest, l.assigned_to].filter(Boolean).join(' · '), `${contactBtns(l)}<button type="button" class="b sec sm" data-fdone="${esc(l.id)}">${ic('check')}Done</button><button type="button" class="ib" data-fmove="${esc(l.id)}" aria-label="Move the date for ${esc(l.name)}">${ic('clock')}</button>`); }).join('')}</div></div>`).join('') || `<div class="card" style="margin-bottom:18px">${empty('cal', 'No follow-ups planned', 'Open an enquiry and set a follow-up date. It then shows up here on the right day.', '<button type="button" class="b sec sm" data-go="enquiries">Open enquiries</button>')}</div>`)
    + (hold.length ? `<div class="fg"><h2>Plots on Hold<span>${hold.length}</span></h2><div class="card rows">${hold.map((p) => { const x = PRIV[p.id] || {}, late = x.hold_until && x.hold_until < t;
      return `<div class="row">${tile(p)}<button type="button" class="t" data-plot="${esc(p.id)}"><b>${esc(plotName(p))}</b><span class="sub${late ? ' late' : ''}">${esc([x.hold_for && 'For ' + x.hold_for, x.hold_until ? (late ? 'Hold ended ' : 'Until ') + day(x.hold_until) : 'No end date'].filter(Boolean).join(' · '))}</span></button><b class="num">${esc(priceOf(p))}</b></div>`; }).join('')}</div></div>` : '');
}
async function moveFollow(l, date, note, msg) {
  if (needSetup()) return;
  try { await api.patchLead(l.id, { follow_up: date }); if (note) await api.addNote(l.id, 'note', note); toast(msg); } catch (e) { fail('Could not save.')(e); }
  refresh();
}

/* ---------- drawers: shared ---------- */
const pd = $('pd'), ld = $('ld'), pf = $('pf'), lf = $('lf');
let dirty = false, plotId = '', leadId = '', noteKind = 'note';
const unsaved = () => dirty || (ld.open && $('n-body').value.trim() !== '');
const leave = async () => !unsaved() || ask('Leave without saving?', 'Your changes will be lost.', 'Leave', true);
function show(d) { dirty = false; if (!d.open) d.showModal(); d.querySelector('h2').focus({ preventScroll: true }); $$('.bd,.two,.two>div', d).forEach((x) => { x.scrollTop = 0; }); }
function shut(d) { dirty = false; $('n-body').value = ''; d.close(); }
async function tryClose(d) { if (await leave()) shut(d); }
[pd, ld].forEach((d) => {
  d.addEventListener('input', (e) => { if (e.target.id !== 'ph-file' && e.target.id !== 'n-body') dirty = true; });
  d.addEventListener('cancel', (e) => { if (e.target !== d) return; e.preventDefault(); tryClose(d); });
  d.addEventListener('mousedown', (e) => { if (e.target === d) tryClose(d); });
  $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => tryClose(d)));
});
window.addEventListener('beforeunload', (e) => { if ((pd.open || ld.open) && unsaved()) e.preventDefault(); });
async function busy(f, fn) { const b = f.querySelector('[type=submit]'), t = b.textContent; b.disabled = true; b.textContent = 'Saving…'; try { await fn(); } catch (e) { fail('Could not save.')(e); } finally { b.disabled = false; b.textContent = t; } }
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { toast('Your browser did not allow copying.', true); } }
const plotText = (p) => { const t = F.tags(p), link = p.published && p.status !== 'sold' ? F.link(p) : '';
  return [`• ${plotName(p)}`, `• ${F.sizeMain(p)} (${F.sizeAlt(p)})`, t.length && '• ' + t.join(', '), p.registry && '• ' + (p.registry === 'registered' ? 'Registered' : 'Unregistered'), `• Price: ${F.price(p)}`, link && '\n' + link].filter(Boolean).join('\n'); };

/* ---------- plot drawer ---------- */
function plotTab(k) { $$('[data-pt]').forEach((b) => b.setAttribute('aria-selected', b.dataset.pt === k)); $$('[data-pp]').forEach((s) => { s.hidden = s.dataset.pp !== k; }); }
$$('[data-pt]').forEach((b) => b.addEventListener('click', () => plotTab(b.dataset.pt)));
function openPlot(p, copy) {
  const n = D.norm(p || { sort: 100 }), x = (!copy && p && PRIV[p.id]) || {};
  plotId = !copy && p ? p.id : '';
  pf.reset();
  $('pd-t').textContent = plotId ? F.title(n) : copy ? 'Copy of ' + F.title(n) : 'Add Plot';
  $('pd-s').textContent = plotId ? [F.place(n), F.sizeMain(n), F.price(n)].join(' · ') : copy ? 'Enter the new plot number' : '';
  $('pd-ph').innerHTML = plotId ? tile(n) : '';
  ['project', 'sector', 'location', 'plot_no', 'size_unit', 'status', 'registry', 'facing', 'road', 'photo_url', 'map_url', 'notes', 'sort'].forEach((k) => { pf.elements[k].value = n[k]; });
  if (copy) pf.elements.plot_no.value = '';
  const E = pf.elements; E.size.value = n.size || ''; E.price_cr.value = n.price_cr ?? ''; E.on_request.checked = !!p && n.price_cr === null; E.features.value = n.features.join(', ');
  ['corner', 'park_facing', 'published', 'featured'].forEach((k) => { E[k].checked = n[k]; });
  PRIV_COLS.forEach((k) => { E['x_' + k].value = x[k] ?? ''; });
  $('p-act').hidden = !plotId;
  $$('[data-pt]').forEach((b) => { b.hidden = b.dataset.pt === 'priv' ? !READY : b.dataset.pt === 'info' ? false : !plotId; });
  const ls = plotId ? LEADS.filter((l) => l.plot_id === plotId) : [];
  $('pt-n').textContent = ls.length || ''; $('p-leads').innerHTML = ls.map((l) => leadRow(l, [l.phone, l.follow_up && 'Follow up ' + day(l.follow_up)].filter(Boolean).join(' · '), chip(l.status))).join('') || empty('chat', 'No enquiries for this plot', 'Open an enquiry and choose this plot to link them.');
  $('p-log').innerHTML = '';
  if (plotId && READY) { const id = plotId; api.history(id).then((h) => { if (plotId === id) $('p-log').innerHTML = h.map((r) => logLi(HI[r.field] || 'stage', esc(histText(r)), [when(r.created_at), who(r.author)])).join('') || `<li style="padding:0">${empty('clock', 'No changes yet', 'Price, status and website changes are listed here.')}</li>`; }).catch(fail('Could not load the history.')); }
  plotTab('info'); syncPhoto(); syncPrice(); show(pd); if (!plotId) E.plot_no.focus();
}
const syncPrice = () => { pf.elements.price_cr.disabled = pf.elements.on_request.checked; };
function syncPhoto() {
  const u = safeImg(pf.elements.photo_url.value);
  $('ph-prev').innerHTML = tile({ photo_url: u, project: pf.elements.project.value, sector: pf.elements.sector.value });
  $('ph-label').textContent = u ? 'Replace this photo' : 'Upload a photo'; $('ph-clear').hidden = !u;
}
pf.addEventListener('change', (e) => { if (/^(project|sector)$/.test(e.target.name)) syncPhoto(); if (e.target.name === 'on_request') syncPrice(); });
$('ph-clear').addEventListener('click', () => { pf.elements.photo_url.value = ''; dirty = true; syncPhoto(); });
async function takePhoto(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Please choose a JPG, PNG or WebP image.', true); return; }
  const save = pf.querySelector('[type=submit]'), id = plotId; save.disabled = true; $('ph-label').textContent = 'Uploading…';
  try { const u = await api.upload(file); if (pd.open && plotId === id) { pf.elements.photo_url.value = u; dirty = true; } } catch (e) { fail('Photo upload failed.')(e); }
  save.disabled = false; syncPhoto();
}
$('ph-file').addEventListener('change', (e) => { takePhoto(e.target.files[0]); e.target.value = ''; });
['dragenter', 'dragover'].forEach((t) => $('drop').addEventListener(t, (e) => { e.preventDefault(); $('drop').classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => $('drop').addEventListener(t, (e) => { e.preventDefault(); $('drop').classList.remove('over'); }));
$('drop').addEventListener('drop', (e) => takePhoto(e.dataTransfer.files[0]));

const plotKey = (p) => [p.project || 'yamuna', p.sector || '', p.plot_no].map((s) => String(s).trim().toLowerCase()).join('|');
pf.addEventListener('submit', async (e) => {
  e.preventDefault();
  const E = pf.elements, v = (k) => E[k].value.trim(), bad = (k, m, tab = 'info') => { plotTab(tab); toast(m, true); E[k].focus(); };
  if (!v('plot_no')) return bad('plot_no', 'Enter the plot number.');
  if (!(+v('size') > 0)) return bad('size', 'Enter the plot size.');
  if (!E.on_request.checked && !(+v('price_cr') > 0)) return bad('price_cr', 'Enter the price, or tick "Price on request".');
  if (v('map_url') && !/^https:\/\//.test(v('map_url'))) return bad('map_url', 'The map link must start with https://');
  for (const k of ['x_cost_cr', 'x_sold_cr']) if (v(k) && !(+v(k) > 0)) return bad(k, 'The price must be more than zero.', 'priv');
  const p = { ...Object.fromEntries(['project', 'sector', 'location', 'plot_no', 'size_unit', 'status', 'registry', 'facing', 'road', 'photo_url', 'map_url', 'notes'].map((k) => [k, v(k)])),
    size: +v('size'), price_cr: E.on_request.checked ? null : +(+v('price_cr')).toFixed(2), features: v('features').split(',').map((s) => s.trim()).filter(Boolean),
    corner: E.corner.checked, park_facing: E.park_facing.checked, published: E.published.checked, featured: E.featured.checked, sort: parseInt(v('sort'), 10) || 100 };
  const x = Object.fromEntries(PRIV_COLS.map((k) => [k, v('x_' + k) || null]));
  if (PLOTS.some((o) => o.id !== plotId && plotKey(o) === plotKey(p)) && !await ask('This plot is already in your list', `${plotName(D.norm(p))} is saved already. Do you want a second one?`, 'Save anyway')) return;
  busy(pf, async () => {
    const isNew = !plotId;
    if (isNew) plotId = (await api.addPlot(p)).id; else await api.patchPlot(plotId, p);
    if (READY && (PRIV[plotId] || Object.values(x).some(Boolean))) await api.savePriv(plotId, x);
    shut(pd); toast(isNew ? 'Plot added' : 'Plot saved'); await refresh();
  });
});
$('p-act').addEventListener('click', (e) => { const p = plotById(plotId);
  menu(e.currentTarget, [['dup', 'Make a copy', async () => { if (await leave()) openPlot(p, true); }], p.published && p.status !== 'sold' && ['ext', 'See on website', F.link(p)], ['copy', 'Copy details', () => copyText(plotText(p))], null, ['del', 'Delete plot', () => delPlot(p), 'red']]); });
async function delPlot(p) {
  if (!await ask(`Delete ${plotName(p)}?`, 'Its private details and history are deleted too, and this cannot be undone. To keep the record, mark it as sold instead.', 'Delete plot', true)) return;
  try { await api.delPlot(p.id); if (pd.open) shut(pd); toast('Plot deleted'); } catch (e) { fail('Could not delete.')(e); }
  refresh();
}

/* ---------- enquiry drawer ---------- */
function syncSteps() { const s = lf.elements.status.value, at = STAGES.findIndex(([k]) => k === s); $('l-steps').innerHTML = STAGES.map(([k, n], i) => `<button type="button" data-s="${k}" aria-pressed="${k === s}" class="${s !== 'lost' && i < at ? 'dn' : ''}">${n}</button>`).join(''); const bar = $('l-steps'), on = bar.querySelector('[aria-pressed=true]'); if (on) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - 16; }
$('l-steps').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-s]'); if (!b || b.dataset.s === lf.elements.status.value) return;
  const id = leadId, to = b.dataset.s;
  if (id) { if (needSetup()) return; await setStage(leadById(id), to, lf.elements.plot_id.value || null); if (leadId !== id || !ld.open) return; const l = leadById(id); lf.elements.status.value = l ? l.status : to; loadNotes(); } else { lf.elements.status.value = to; dirty = true; }
  syncSteps();
});
function leadTab(k) { $('l-two').dataset.tab = k; $$('[data-lt]').forEach((b) => b.setAttribute('aria-selected', b.dataset.lt === k)); }
$$('[data-lt]').forEach((b) => b.addEventListener('click', () => leadTab(b.dataset.lt)));
function openLead(l) {
  leadId = l ? l.id : ''; const x = l || { status: 'new', source: 'phone', details: {} }, E = lf.elements;
  lf.reset(); $('n-body').value = '';
  $('ld-t').textContent = l ? l.name : 'Add Enquiry'; $('ld-s').textContent = l ? [l.phone, SOURCE[l.source] || l.source, when(l.created_at)].filter(Boolean).join(' · ') : 'For calls, WhatsApp messages and walk-ins';
  $('ld-a').hidden = !l; $('ld-a').textContent = l ? initials(l.name) : '';
  E.source.innerHTML = Object.entries(SOURCE[x.source] ? SOURCE : { [x.source]: x.source, ...SOURCE }).map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join('');
  E.plot_id.innerHTML = '<option value="">Not decided</option>' + PLOTS.filter((p) => p.status !== 'sold' || p.id === x.plot_id).map((p) => `<option value="${esc(p.id)}">${esc(`${plotName(p)} · ${F.sizeMain(p)} · ${F.price(p)}`)}</option>`).join('');
  ['name', 'phone', 'interest', 'budget', 'source', 'assigned_to', 'message', 'status', 'follow_up', 'plot_id'].forEach((k) => { E[k].value = x[k] ?? ''; });
  $('l-side').hidden = $('l-act').hidden = $('l-facts-w').hidden = !l; $('l-two').classList.toggle('one', !l); $('l-lt').hidden = !l; ld.classList.toggle('wide', !!l);
  $('l-contact').innerHTML = '';
  if (l) {
    const ph = intl(l.phone);
    if (ph.length >= 8) $('l-contact').innerHTML = `<a class="b sec sm" href="tel:+${ph}">${ic('call')}<span class="dk">Call</span></a><a class="b wa sm" href="${esc(waTo(l.phone))}" target="_blank" rel="noopener">${ic('wa')}<span class="dk">WhatsApp</span></a>`;
    const same = LEADS.filter((o) => o.id !== l.id && phoneKey(o.phone) === phoneKey(l.phone)).length;
    const facts = [...Object.entries(l.details).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v]), ['Sent from page', l.page], ['Same phone number', same ? `${same} other ${same > 1 ? 'enquiries' : 'enquiry'}` : '']].filter(([, v]) => v);
    $('l-facts-w').hidden = !facts.length; $('l-facts').innerHTML = facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    loadNotes();
  }
  setKind('note'); leadTab('info'); syncSteps(); syncShare(); show(ld); syncSteps(); if (!l) E.name.focus();
}
async function loadNotes() {
  const id = leadId, l = leadById(id); if (!READY || !l) { $('n-log').innerHTML = ''; return; }
  try { const n = await api.notes(id); if (id !== leadId) return; $('n-log').innerHTML = n.map((r) => logLi(r.kind, esc(r.body), [NOTE[r.kind], when(r.created_at), who(r.author)])).join('') + logLi('plus', 'Enquiry received', [when(l.created_at), SOURCE[l.source] || l.source]); } catch (e) { fail('Could not load notes.')(e); }
}
const syncShare = () => { $('l-share-w').hidden = !plotById(lf.elements.plot_id.value) || intl(lf.elements.phone.value).length < 8; };
lf.addEventListener('input', syncShare);
$('l-share').addEventListener('click', () => window.open(waTo(lf.elements.phone.value, `Hello ${lf.elements.name.value.trim()}, here are the plot details from SKD Group:\n\n${plotText(plotById(lf.elements.plot_id.value))}\n\nWhen would you like to visit the site?`), '_blank', 'noopener'));
$$('[data-in]').forEach((b) => b.addEventListener('click', () => { lf.elements.follow_up.value = b.dataset.in ? inDays(+b.dataset.in) : ''; dirty = true; }));
function setKind(k) { noteKind = k; $$('[data-k]', $('n-kind')).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); }
$('n-kind').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) setKind(b.dataset.k); });
$('n-save').addEventListener('click', async (e) => {
  if (needSetup()) return;
  const b = e.currentTarget, body = $('n-body').value.trim(); if (!body) { toast('Write a short note first.', true); $('n-body').focus(); return; }
  b.disabled = true;
  try { await api.addNote(leadId, noteKind, body); $('n-body').value = ''; toast('Saved'); await loadNotes(); api.activity().then((a) => { ACT = a; renderDash(); }).catch(console.error); } catch (err) { fail('Could not save the note.')(err); }
  b.disabled = false;
});
lf.addEventListener('submit', (e) => {
  e.preventDefault(); if (needSetup()) return;
  const v = (k) => lf.elements[k].value.trim();
  if (!v('name')) { leadTab('info'); toast('Enter a name.', true); lf.elements.name.focus(); return; }
  if (digits(v('phone')).length < 6) { leadTab('info'); toast('Enter a phone number.', true); lf.elements.phone.focus(); return; }
  const x = { name: v('name'), phone: v('phone'), source: v('source'), ...Object.fromEntries(['interest', 'budget', 'assigned_to', 'message', 'follow_up', 'plot_id'].map((k) => [k, v(k) || null])) };
  const typed = $('n-body').value.trim();
  busy(lf, async () => {
    if (leadId) { await api.patchLead(leadId, x); if (typed) await api.addNote(leadId, noteKind, typed); } else await api.addLead({ ...x, status: v('status') });
    shut(ld); toast('Enquiry saved'); await refresh();
  });
});
$('l-act').addEventListener('click', (e) => { const l = leadById(leadId); menu(e.currentTarget, [['copy', 'Copy phone number', () => copyText(l.phone)], null, ['del', 'Delete enquiry', () => delLead(l), 'red']]); });
async function delLead(l) {
  if (needSetup() || !await ask(`Delete the enquiry from ${l.name}?`, 'All its notes are deleted too, and this cannot be undone.', 'Delete enquiry', true)) return;
  try { await api.delLead(l.id); if (ld.open) shut(ld); toast('Enquiry deleted'); } catch (e) { fail('Could not delete.')(e); }
  refresh();
}

/* ---------- search everything ---------- */
let hits = [], hit = 0;
function openCmd() { if ($$('dialog[open]').length) return; $('cmd-q').value = ''; findAll(); $('cmd').showModal(); $('cmd-q').focus(); }
function findAll() {
  const q = $('cmd-q').value.trim().toLowerCase(), qd = digits(q), has = (...a) => a.join(' ').toLowerCase().includes(q);
  const ls = LEADS.filter((l) => !q || has(l.name, l.interest, l.message) || (qd.length > 3 && digits(l.phone).includes(qd))).slice(0, q ? 6 : 4);
  const ps = PLOTS.filter((p) => { const x = PRIV[p.id] || {}; return !q || has(F.title(p), F.place(p), x.owner_name, x.hold_for, x.sold_to) || (qd.length > 3 && digits(x.owner_phone).includes(qd)); }).slice(0, q ? 6 : 4);
  hits = ls.map((l) => () => openLead(l)).concat(ps.map((p) => () => openPlot(p))); hit = 0;
  const b = (i, a, t, s) => `<button type="button" data-hit="${i}">${a}<b>${esc(t)}</b><span class="sub">${esc(s)}</span></button>`;
  $('cmd-r').innerHTML = (ls.length ? '<h3>Customers</h3>' + ls.map((l, i) => b(i, ava(l.name), l.name, `${l.phone} · ${STAGE[l.status] || l.status}`)).join('') : '') + (ps.length ? '<h3>Plots</h3>' + ps.map((p, i) => b(ls.length + i, tile(p), plotName(p), `${F.price(p)} · ${STATUS[p.status]}`)).join('') : '') || empty('search', 'Nothing found', 'Try a name, a phone number or a plot number.');
  mark();
}
const mark = () => $$('[data-hit]').forEach((b, i) => { b.classList.toggle('on', i === hit); if (i === hit) b.scrollIntoView({ block: 'nearest' }); });
const runHit = (i) => { if (!hits[i]) return; $('cmd').close(); hits[i](); };
$('cmd-q').addEventListener('input', findAll);
$('cmd').addEventListener('keydown', (e) => { if (/^Arrow(Up|Down)$/.test(e.key) && hits.length) { e.preventDefault(); hit = (hit + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); } if (e.key === 'Enter') { e.preventDefault(); runHit(hit); } });
$('cmd').addEventListener('click', (e) => { if (e.target === $('cmd')) $('cmd').close(); const b = e.target.closest('[data-hit]'); if (b) runHit(+b.dataset.hit); });
$('kbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !$('v-app').hidden) { e.preventDefault(); openCmd(); } });

/* ---------- page events ---------- */
document.addEventListener('click', async (e) => {
  const t = (s) => e.target.closest(s); let b;
  if (t('.pop')) return;
  if ((b = t('[data-eye]'))) { const i = b.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password'); e.preventDefault(); return; }
  if ((b = t('[data-go]'))) go(b.dataset.go);
  else if ((b = t('[data-kpi]'))) { const [v, tab] = b.dataset.kpi.split(':'); if (v === 'plots') { resetFilters('p'); pTab = tab; } if (v === 'enquiries') { resetFilters('l'); lTab = tab; lLay = 'list'; } render(); go(v); }
  else if ((b = t('[data-clear]'))) { resetFilters(b.dataset.clear); render(); }
  else if (t('[data-cmd]')) openCmd();
  else if ((b = t('[data-me]'))) menu(b, [phone.matches && ROLE === 'owner' && ['users', 'Team', () => go('team')], ['key', 'Change password', ownPassword], ['ext', 'View website', '/'], null, D.LIVE ? ['out', 'Sign out', () => api.signOut()] : ['del', 'Reset demo', async () => { if (await ask('Reset the demo?', 'Your demo changes in this browser will be lost.', 'Reset', true)) { api.reset(); location.reload(); } }, 'red']]);
  else if ((b = t('#b-new'))) menu(b, [['map', 'Add plot', () => openPlot()], ['chat', 'Add enquiry', () => { if (!needSetup()) openLead(); }], ['pen', 'Write blog post', () => BLOG.create()], ROLE === 'owner' && ['users', 'Add team member', addPerson]]);
  else if (t('[data-add-plot]')) openPlot();
  else if (t('[data-add-lead]')) { if (!needSetup()) openLead(); }
  else if ((b = t('[data-pmenu]'))) plotMenu(plotById(b.dataset.pmenu), b);
  else if ((b = t('[data-lmenu]'))) leadMenu(leadById(b.dataset.lmenu), b);
  else if ((b = t('[data-tmenu]'))) personMenu(b.dataset.tmenu, b);
  else if ((b = t('[data-fdone]'))) moveFollow(leadById(b.dataset.fdone), null, 'Follow-up done', 'Follow-up done');
  else if ((b = t('[data-fmove]'))) { const l = leadById(b.dataset.fmove); menu(b, [['cal', 'Tomorrow', () => moveFollow(l, inDays(1), '', 'Moved to tomorrow')], ['cal', 'In 3 days', () => moveFollow(l, inDays(3), '', 'Moved')], ['cal', 'In a week', () => moveFollow(l, inDays(7), '', 'Moved')], ['edit', 'Choose a date', () => openLead(l)]]); }
  else if ((b = t('[data-play]'))) { pLay = b.dataset.play; pref('plots', pLay); renderPlots(); }
  else if ((b = t('[data-llay]'))) { lLay = b.dataset.llay; pref('leads', lLay); renderLeads(); }
  else if ((b = t('[data-bulk]'))) bulk(b.dataset.bulk);
  else if (t('input,select,label,a')) return;
  else if ((b = t('[data-plot]'))) openPlot(plotById(b.dataset.plot));
  else if ((b = t('[data-lead]'))) { const l = leadById(b.dataset.lead); if (pd.open) { if (!await leave()) return; shut(pd); } openLead(l); }
});
function resetFilters(k) { (k === 'p' ? ['p-q', 'p-project', 'p-sector'] : ['l-q', 'l-who', 'l-src']).forEach((id) => { $(id).value = ''; }); if (k === 'p') pTab = ''; else lTab = ''; }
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
  const ids = [...sel], many = `${ids.length} plot${ids.length > 1 ? 's' : ''}`, x = what === 'show' ? { published: true } : what === 'hide' ? { published: false } : { status: what };
  const label = what === 'show' ? `Show ${many} on the website?` : what === 'hide' ? `Hide ${many} from the website?` : `Mark ${many} as ${STATUS[what].toLowerCase()}?`;
  if (!await ask(label, 'You can change this again at any time.', 'Yes, continue')) return;
  let n = 0; for (const id of ids) { try { await api.patchPlot(id, x); n++; } catch (e) { console.error(e); } }
  toast(`${n} of ${ids.length} plots updated`, n < ids.length); sel.clear(); refresh();
}
['p-q', 'p-project', 'p-sector', 'p-sort'].forEach((id) => $(id).addEventListener('input', renderPlots));
['l-q', 'l-who', 'l-src'].forEach((id) => $(id).addEventListener('input', renderLeads));
phone.addEventListener('change', render);
window.addEventListener('popstate', () => { if (!$('v-app').hidden) go(location.hash.slice(1)); });
let dragId = null; const bd = $('l-body');
bd.addEventListener('dragstart', (e) => { const c = e.target.closest('[data-drag]'); dragId = c && c.dataset.drag; });
bd.addEventListener('dragover', (e) => { const c = e.target.closest('[data-col]'); $$('.col.over').forEach((x) => x !== c && x.classList.remove('over')); if (c && dragId) { e.preventDefault(); c.classList.add('over'); } });
bd.addEventListener('dragend', () => { dragId = null; $$('.col.over').forEach((x) => x.classList.remove('over')); });
bd.addEventListener('drop', (e) => { const c = e.target.closest('[data-col]'); if (c && dragId) { e.preventDefault(); setStage(leadById(dragId), c.dataset.col); } });

/* ---------- team ---------- */
$('t-roles').innerHTML = [['Add, edit and sell plots', 1], ['Work on enquiries, notes and follow-ups', 1], ['See owner names, phones and prices', 1], ['Import and export lists', 1], ['Write blog drafts', 1], ['Publish and delete blog posts', 0], ['Change website text and photos', 0], ['Add and remove people', 0], ['Set a new password for someone', 0]].map(([n, m]) => `<tr><td>${n}</td><td>${ic('check')}<span style="position:absolute;opacity:0">Yes</span></td><td>${m ? ic('check') + '<span style="position:absolute;opacity:0">Yes</span>' : '<span class="sub">No</span>'}</td></tr>`).join('');
async function loadTeam() {
  $('t-setup').hidden = true;
  try {
    TEAM = await api.team.list(); $('t-card').hidden = $('t-new').hidden = false;
    $('t-list').innerHTML = `<table><thead><tr><th>Person</th><th class="dk">Role</th><th class="dk">Added</th><th></th></tr></thead><tbody>${TEAM.map((m) => `<tr><td><div class="ent">${ava(m.name || m.email)}<div style="overflow-wrap:anywhere"><b>${esc(m.name || m.email.split('@')[0])}${m.email === ME ? ' <span class="sub" style="display:inline">(you)</span>' : ''}</b><span class="sub">${esc(m.email)}</span><span class="chip mo${m.role === 'owner' ? ' new' : ''}" style="width:max-content;margin-top:5px">${m.role === 'owner' ? 'Main admin' : 'Team member'}</span></div></div></td><td class="dk"><span class="chip${m.role === 'owner' ? ' new' : ''}">${m.role === 'owner' ? 'Main admin' : 'Team member'}</span></td><td class="dk">${m.created_at ? esc(day(iso(new Date(m.created_at)))) : ''}</td><td><div class="acts">${m.email === ME ? '' : `<button type="button" class="ib" data-tmenu="${esc(m.email)}" aria-label="More for ${esc(m.name || m.email)}">${ic('dots')}</button>`}</div></td></tr>`).join('')}</tbody></table>`;
  } catch (e) {
    $('t-card').hidden = $('t-new').hidden = true; $('t-setup').hidden = false;
    $('t-setup').innerHTML = ic('info') + `<div>${e.setup ? '<b>The team list could not be loaded.</b> Check your internet and reload. If it stays like this, the function named <b>team</b> is missing in Supabase, Edge Functions.' : esc(e.message)}</div>`;
  }
}
const strong = (p) => { if (p.length < 8) throw new Error('The password needs at least 8 characters.'); };
const PW = 'minlength="8" maxlength="72" autocomplete="new-password"';
function addPerson() {
  form({ title: 'Add a Team Member', text: 'They can sign in at once with this email and password.', yes: 'Add person', fields: [['name', 'Name', 'text', 'maxlength="80" autocomplete="off"'], ['email', 'Email', 'email', 'autocomplete="off"'], ['password', 'Password, at least 8 characters', 'password', PW]],
    run: async (v) => { const name = v.name.trim(), email = v.email.trim().toLowerCase(); if (!name) throw new Error('Enter a name.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a full email address.'); strong(v.password); await api.team.add({ name, email, password: v.password }); if (view === 'team') loadTeam(); else go('team'); return `${name} can sign in now`; } });
}
$('t-new').addEventListener('click', addPerson);
function ownPassword() {
  form({ title: 'Change Your Password', yes: 'Save password', fields: [['password', 'New password, at least 8 characters', 'password', PW], ['again', 'New password again', 'password', PW]],
    run: async (v) => { strong(v.password); if (v.password !== v.again) throw new Error('The two passwords are not the same.'); await api.team.own(v.password); return 'Password changed'; } });
}
function personMenu(email, btn) {
  const m = TEAM.find((x) => x.email === email), n = m.name || email;
  menu(btn, [['key', 'Set new password', () => form({ title: `Set Password for ${n}`, text: 'Tell them the new password yourself. No email is sent.', yes: 'Save password', fields: [['password', 'New password, at least 8 characters', 'password', PW]], run: async (v) => { strong(v.password); await api.team.password({ email, password: v.password }); return 'Password saved'; } })], null,
    ['del', 'Remove from team', async () => { if (!await ask(`Remove ${n}?`, 'They can no longer sign in or see anything. The plots, enquiries and notes they added stay.', 'Remove', true)) return; try { await api.team.remove({ email }); toast(`${n} removed`); } catch (e) { fail('')(e); } loadTeam(); }, 'red']]);
}

/* ---------- website editor ---------- */
const WPAGES = [['index.html', 'Home'], ['yamuna-expressway.html', 'Yamuna Expressway'], ['dholera.html', 'Dholera'], ['anandvan.html', 'SKD Anandvan'], ['plots.html', 'Available plots'], ['blog.html', 'Blog'], ['about.html', 'About us'], ['contact.html', 'Contact us'], ['privacy.html', 'Privacy Policy'], ['terms-of-use.html', 'Terms of Use'], ['terms.html', 'Terms and Conditions'], ['cookies.html', 'Cookie Policy'], ['disclaimer.html', 'Disclaimer']];
const pageName = (p) => (p === '*' ? 'All pages' : (WPAGES.find((x) => x[0] === p) || [0, p])[1]);
const W = { page: 'index.html', size: 'desk', saved: {}, draft: {}, files: {}, hist: [], ok: false, started: false, cms: null, pick: null };
const wf = $('w-frame'), wp = $('w-panel');
const wval = (id) => (id in W.draft ? (W.draft[id].value === null ? undefined : W.draft[id].value) : W.saved[id]);
const wmap = () => { const m = { ...W.saved }; Object.entries(W.draft).forEach(([id, d]) => { if (d.value === null) delete m[id]; else m[id] = d.value; }); return m; };
$('w-page').innerHTML = WPAGES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');

async function loadWeb() {
  try { const r = await api.cms.load(); W.ok = !!r; $('w-setup').hidden = W.ok; if (r) { W.saved = Object.fromEntries(r.rows.map((x) => [x.page + '|' + x.key, x.value])); W.hist = r.hist; } } catch (e) { fail('Could not load the website changes.')(e); }
}
async function openWeb() {
  fitWeb(); if (W.started) return; W.started = true;
  wp.innerHTML = '<div class="sk" style="height:180px;margin:18px"></div>'; await loadWeb(); showPage(W.page);
}
function showPage(p, then) {
  W.page = p; W.cms = W.pick = null; W.then = then; $('w-page').value = p; $('w-open').href = p; homePanel();
  wf.src = p + '?cms=1';
}
wf.addEventListener('load', () => {
  let c; try { c = wf.contentWindow.SKD_CMS; } catch (e) { /* left the site */ }
  if (!c || !c.ready) { if (wf.getAttribute('src')) toast('This page could not be opened for changes. Reload and try again.', true); return; }
  W.cms = c; c.onPick(picked); c.set(wmap()); if (W.then) { const id = W.then; W.then = null; picked(c.show(id)); }
});
function fitWeb() {
  const b = $('w-box'), w = W.size === 'phone' || phone.matches ? 390 : 1280, s = Math.min(1, b.clientWidth / w);
  if (!b.clientWidth) return;
  wf.style.width = w + 'px'; wf.style.height = b.clientHeight / s + 'px'; wf.style.transform = `scale(${s})`; wf.style.left = Math.max(0, (b.clientWidth - w * s) / 2) + 'px';
}
addEventListener('resize', fitWeb);
$('w-page').addEventListener('change', (e) => showPage(e.target.value));
$$('[data-wsize]').forEach((b) => b.addEventListener('click', () => { W.size = b.dataset.wsize; $$('[data-wsize]').forEach((x) => x.setAttribute('aria-pressed', x === b)); fitWeb(); }));

/* remember a change; null = back to the original */
function setDraft(id, orig, value, kind) {
  if (value !== null && value === orig) value = null;
  const was = id in W.saved ? W.saved[id] : null;
  if (value === was) delete W.draft[id]; else W.draft[id] = { value, orig, kind };
  if (W.cms) W.cms.set(wmap()); pubBtn();
}
function pubBtn() { const n = Object.keys(W.draft).length, b = $('w-pub'); b.disabled = !n || !W.ok; b.textContent = n ? `Publish ${n} change${n > 1 ? 's' : ''}` : 'Publish'; }

const cut = (s, n = 60) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const DET = { phone: 'Phone number', whatsapp: 'WhatsApp number', email: 'Email' };
const kindOf = (key) => ({ i: 'Photo', a: 'Photo description', l: 'Link', m: key === 'm:title' ? 'Google title' : 'Google description', d: DET[key.slice(2)] }[key[0]] || 'Text');
const wImg = (u) => (/^(https:\/\/|assets\/|data:image\/|blob:)/.test(u || '') ? `<img class="ph" src="${esc(u)}" alt="">` : '');
const showPh = (p) => (/^91\d{10}$/.test(p) ? `+91 ${p.slice(2, 7)} ${p.slice(7)}` : '+' + p);
const nice = (key, v) => (key[0] === 'l' ? 'Opens ' + (WPAGES.some(([p]) => p === v) ? pageName(v) : v) : /^d:(phone|whatsapp)$/.test(key) ? showPh(v) : v);
function changeRow(page, key, orig, value, sub, btn) {
  const what = key[0] === 'i' ? (value === null ? 'Original photo' : 'New photo') : value === null ? cut(nice(key, orig)) || 'Original' : value === '' ? 'Removed: ' + cut(orig, 44) : cut(nice(key, value));
  return `<div class="row">${key[0] === 'i' ? wImg(value === null ? orig : value) : ''}<button type="button" class="t" data-wgo="${esc(page + '|' + key)}"><b>${esc(what)}</b><span class="sub">${esc(sub)}</span></button>${btn}</div>`;
}
function homePanel() {
  W.pick = null; if (W.cms) W.cms.clear(); wp.classList.remove('on');
  const dr = Object.entries(W.draft), split = (id) => [id.slice(0, id.indexOf('|')), id.slice(id.indexOf('|') + 1)];
  wp.innerHTML = `<div class="wb"><div class="whint">${ic('edit')}<div><b>Click any text or photo to change it</b><span class="sub">Nothing goes live until you press Publish.</span></div></div>
    <div class="wq"><button type="button" class="b sec" data-wdo="contact">${ic('call')}Contact details</button><button type="button" class="b sec" data-wdo="google">${ic('search')}Google title and description</button></div></div>
    ${dr.length ? `<div class="wb"><div class="ch"><h2>Not Published Yet</h2><button type="button" class="lnk" style="margin-left:auto" data-wdo="discard">Discard all</button></div><div class="rows">${dr.map(([id, d]) => { const [p, k] = split(id); return changeRow(p, k, d.orig, d.value, `${kindOf(k)} · ${pageName(p)}`, `<button type="button" class="ib" data-wundo="${esc(id)}" aria-label="Discard this change">${ic('x')}</button>`); }).join('')}</div></div>` : ''}
    ${W.hist.length ? `<div class="wb"><div class="ch"><h2>Recent Changes</h2></div><div class="rows">${W.hist.slice(0, 12).map((h, i) => changeRow(h.page, h.key, h.original, h.new_value, [pageName(h.page), when(h.created_at), who(h.author)].filter(Boolean).join(' · '), `<button type="button" class="ib" data-wback="${i}" aria-label="Bring back what was there before" title="Bring back what was there before">${ic('back')}</button>`)).join('')}</div></div>` : ''}`;
}
const NONE = { video: ['This is a video', 'Videos are too large to change here. Click the text on top of it to change the words.'], auto: ['This part fills itself in', 'Plot cards and numbers come from Plots. Change them there.'], empty: ['Nothing to change here', 'Click directly on a text or a photo.'] };
function picked(f) {
  if (!f) return homePanel();
  W.pick = f; wp.classList.add('on'); wp.scrollTop = 0;
  const head = (t, s = '') => `<div class="ch"><h2>${esc(t)}</h2><button type="button" class="ib" style="margin:-6px -6px -6px auto" data-wdo="home" aria-label="Close">${ic('x')}</button></div>${s ? `<p class="sub" style="margin:-6px 0 14px">${esc(s)}</p>` : ''}`;
  if (f.none) { wp.innerHTML = `<div class="wb">${head(...(f.none === 'auto' && W.page === 'blog.html' ? ['This part fills itself in', 'Articles come from Blog. Write and change them there.'] : NONE[f.none]))}${f.none === 'auto' && W.page === 'blog.html' ? '<button type="button" class="b sec" data-go="blog">Open Blog</button>' : ''}${f.none === 'auto' && W.page === 'plots.html' ? '<button type="button" class="b sec" data-go="plots">Open Plots</button>' : ''}</div>`; return; }
  const first = f.texts[0] || f.photo || f.link, uses = first ? W.cms.count(first.id) : 1;
  const note = first && first.page === '*' ? 'This is at the top or bottom of every page, so it changes on all of them.' : uses > 1 && !(f.texts.length > 1) ? `This is used ${uses} times on this page. All of them change.` : '';
  const seenT = new Set(), T = f.texts.filter((t) => !seenT.has(t.id) && seenT.add(t.id));
  const L = f.link && !/^(tel:|mailto:|https:\/\/wa\.me)/.test(f.link.orig) ? f.link : null, contact = f.link && !L || T.some((t) => t.orig.includes(W.cms.email) || /90910 ?10909/.test(t.orig));
  let h = `<div class="wb">${head(f.photo ? 'Change Photo' : 'Change Text', note)}`;
  if (f.photo) {
    const r = f.photo.el.getBoundingClientRect(), big = (n) => Math.ceil(n * 2 / 100) * 100;
    h += `<label class="drop wd" id="w-drop"><span id="w-prev">${wImg(wval(f.photo.id) || f.photo.orig)}</span><b>Choose a new photo</b><span class="sub">JPG, PNG or WebP, ${r.width > r.height * 1.15 ? 'wide' : r.height > r.width * 1.15 ? 'tall' : 'square'} shape, about ${big(r.width)} × ${big(r.height)} or larger</span><input type="file" id="w-file" accept="image/jpeg,image/png,image/webp" hidden></label>
      <label class="f" style="margin-top:14px"><span>What the photo shows <em>(for Google and blind visitors)</em></span><input data-wt="${esc(f.alt.id)}" maxlength="250" value="${esc(wval(f.alt.id) ?? f.alt.orig)}"></label>`;
  }
  h += T.map((t, i) => { const v = W.cms.fix(wval(t.id) ?? t.orig); return `<label class="f wt"><span>${T.length > 1 ? 'Part ' + (i + 1) : 'Text'}</span><textarea data-wt="${esc(t.id)}" maxlength="5000" rows="${Math.min(9, Math.ceil(Math.max(v.length, 1) / 34))}">${esc(v)}</textarea></label>`; }).join('');
  if (T.length) h += '<p class="sub">Leave it empty to remove it from the page.</p>';
  if (contact) h += `<button type="button" class="b sec" style="margin-top:12px" data-wdo="contact">${ic('call')}Change contact details everywhere</button>`;
  if (L) { const v = wval(L.id) ?? L.orig, pg = WPAGES.some(([p]) => p === v); h += `<div class="f" style="margin-top:16px"><span>When clicked, open</span><select id="w-lp" aria-label="Page to open">${WPAGES.map(([p, n]) => `<option value="${p}"${p === v ? ' selected' : ''}>${n}</option>`).join('')}<option value="+"${pg ? '' : ' selected'}>Another link</option></select><input id="w-lu" aria-label="Link" value="${pg ? '' : esc(v)}" placeholder="https://" style="margin-top:8px"${pg ? ' hidden' : ''}></div><p class="err" id="w-le" role="alert"></p>`; }
  h += `<div class="wft"><button type="button" class="b sec" id="w-reset" data-wdo="reset">${ic('back')}Put back original</button><button type="button" class="b pri" data-wdo="home">Done</button></div></div>`;
  wp.innerHTML = h; resetBtn();
}
const pickItems = () => { const f = W.pick; return f && !f.none ? [...f.texts, f.photo, f.alt, f.link].filter(Boolean) : []; };
function resetBtn() { const b = $('w-reset'); if (b) b.hidden = !pickItems().some((i) => wval(i.id) !== undefined); }
wp.addEventListener('input', (e) => {
  const el = e.target, id = el.dataset.wt;
  if (id) { const it = W.cms.items.find((i) => i.id === id), v = el.value.replace(/\s+/g, ' ').trim(); setDraft(id, it.orig, v === W.cms.fix(it.orig) ? null : v, it.kind); }
  if (el.id === 'w-lp') { $('w-lu').hidden = el.value !== '+'; $('w-le').textContent = ''; if (el.value !== '+') setDraft(W.pick.link.id, W.pick.link.orig, el.value, 'link'); else $('w-lu').focus(); }
  if (el.id === 'w-lu') {
    let v = el.value.trim(); if (/^(www\.|[a-z0-9-]+\.(com|in|org|net|gov)\b)/i.test(v)) v = 'https://' + v; v = v.replace(/^http:/i, 'https:');
    const good = /^(https:\/\/[^\s]+\.[^\s]+|#[\w-]+|[a-z0-9-]+\.html([#?][^\s]*)?)$/.test(v); $('w-le').textContent = good ? '' : 'Paste a full link that starts with https://';
    setDraft(W.pick.link.id, W.pick.link.orig, good ? v : (W.saved[W.pick.link.id] ?? null), 'link');
  }
  resetBtn();
});
async function newPhoto(file) {
  const p = W.pick && W.pick.photo; if (!file || !p) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Please choose a JPG, PNG or WebP photo.', true);
  if (file.size > 30e6) return toast('This photo is over 30 MB. Please choose a smaller one.', true);
  try { (await createImageBitmap(file)).close(); } catch (e) { return toast('This photo could not be read.', true); }
  const u = URL.createObjectURL(file); W.files[u] = file; setDraft(p.id, p.orig, u, 'photo'); if (W.pick && W.pick.photo === p) { $('w-prev').innerHTML = wImg(u); resetBtn(); }
}
wp.addEventListener('change', (e) => { if (e.target.id === 'w-file') newPhoto(e.target.files[0]); });
wp.addEventListener('dragover', (e) => { const d = e.target.closest('#w-drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
wp.addEventListener('dragleave', (e) => { const d = e.target.closest('#w-drop'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('over'); });
wp.addEventListener('drop', (e) => { const d = e.target.closest('#w-drop'); if (d) { e.preventDefault(); d.classList.remove('over'); newPhoto(e.dataTransfer.files[0]); } });
function goItem(id) { const p = id.slice(0, id.indexOf('|')), k = id.slice(id.indexOf('|') + 1); if (k[0] === 'd') return contactForm(); if (k[0] === 'm') return p === W.page ? googleForm() : showPage(p); if (p !== '*' && p !== W.page) showPage(p, id); else if (W.cms) { const f = W.cms.show(id); if (f) picked(f); else toast('This is no longer on the page.'); } }
function contactForm() {
  const C = W.cms; if (!C) return; const cur = (k, d) => wval('*|d:' + k) || d;
  form({ title: 'Contact Details', text: 'Changes every page, button and link that uses them.', yes: 'Use these', fields: [['phone', DET.phone, 'tel', `required value="${esc(showPh(cur('phone', C.phone)))}"`], ['whatsapp', DET.whatsapp, 'tel', `required value="${esc(showPh(cur('whatsapp', C.phone)))}"`], ['email', DET.email, 'email', `required value="${esc(cur('email', C.email))}"`]],
    run: async (v) => {
      const ph = intl(v.phone), wa = intl(v.whatsapp), em = v.email.trim().toLowerCase();
      if (ph.length < 11 || ph.length > 15) throw new Error('Enter the full phone number.'); if (wa.length < 11 || wa.length > 15) throw new Error('Enter the full WhatsApp number.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) throw new Error('Enter a full email address.');
      setDraft('*|d:phone', C.phone, ph); setDraft('*|d:whatsapp', C.phone, wa); setDraft('*|d:email', C.email, em); homePanel(); return 'Ready. Press Publish to make it live';
    } });
}
function googleForm() {
  const C = W.cms; if (!C) return; const t = C.items.find((i) => i.kind === 'title'), d = C.items.find((i) => i.kind === 'desc'), v = (i) => esc(wval(i.id) || i.orig);
  form({ title: 'How This Page Looks on Google', text: `For the page: ${pageName(W.page)}. Google can take a few days to show a change.`, yes: 'Use these', fields: [['t', 'Title, up to 60 letters', 'text', `required maxlength="110" value="${v(t)}"`], ['d', 'Description, up to 160 letters', 'text', `required maxlength="300" value="${v(d)}"`]],
    run: async (x) => { if (!x.t.trim() || !x.d.trim()) throw new Error('Fill in both.'); setDraft(t.id, t.orig, x.t.trim()); setDraft(d.id, d.orig, x.d.trim()); homePanel(); return 'Ready. Press Publish to make it live'; } });
}
wp.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.wdo === 'home') homePanel();
  else if (d.wdo === 'contact') contactForm();
  else if (d.wdo === 'google') googleForm();
  else if (d.wdo === 'reset') { pickItems().forEach((i) => setDraft(i.id, i.orig, null, i.kind)); picked(W.pick); }
  else if (d.wdo === 'discard') { if (await ask('Discard all changes?', 'Changes you have not published will be lost.', 'Discard', true)) { W.draft = {}; W.cms && W.cms.set(wmap()); pubBtn(); homePanel(); } }
  else if (d.wundo) { delete W.draft[d.wundo]; W.cms && W.cms.set(wmap()); pubBtn(); homePanel(); }
  else if (d.wback) { const h = W.hist[d.wback]; setDraft(h.page + '|' + h.key, h.original, h.old_value); homePanel(); toast(W.draft[h.page + '|' + h.key] ? 'Ready. Press Publish to bring it back' : 'This is already how it is'); }
  else if (d.wgo) goItem(d.wgo);
});
$('w-pub').addEventListener('click', async () => {
  const b = $('w-pub'), todo = Object.entries(W.draft); if (!todo.length) return; b.disabled = true; b.textContent = 'Publishing…';
  try {
    const ups = [], dels = [];
    for (const [id, d] of todo) {
      const page = id.slice(0, id.indexOf('|')), key = id.slice(id.indexOf('|') + 1); let value = d.value;
      if (value && W.files[value]) { const u = value; value = await api.cms.upload(W.files[u]); if (W.draft[id] === d) d.value = value; } // uploaded once, even if publishing has to be tried again
      if (value === null) dels.push({ page, key, original: d.orig }); else ups.push({ page, key, original: d.orig, value });
    }
    await api.cms.save(ups, dels); todo.forEach(([id, d]) => { if (W.draft[id] === d) delete W.draft[id]; });
    await loadWeb(); if (W.cms) W.cms.set(wmap()); homePanel(); toast('Published. It is live on the website');
  } catch (e) { fail('Could not publish.')(e); }
  pubBtn();
});
addEventListener('beforeunload', (e) => { if (Object.keys(W.draft).length) e.preventDefault(); });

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
$('p-more').addEventListener('click', (e) => menu(e.currentTarget, [['down', 'Export this list', () => { download('skd-plots', csv(CSV_COLS, shownPlots())); toast(`${shownPlots().length} of ${PLOTS.length} plots downloaded`); }], ['up', 'Import from a CSV file', () => $('csv-file').click()], ['file', 'Download a blank template', () => download('skd-plots-template', csv(CSV_COLS, []))]]));
$('l-export').addEventListener('click', () => { download('skd-enquiries', csv(['received', 'name', 'phone', 'interest', 'budget', 'stage', 'follow_up', 'assigned_to', 'came_from', 'plot', 'message', 'details'],
  shownLeads().map((l) => ({ ...l, received: when(l.created_at), stage: STAGE[l.status] || l.status, came_from: SOURCE[l.source] || l.source, plot: plotById(l.plot_id) ? plotName(plotById(l.plot_id)) : '', details: Object.entries(l.details).map(([k, v]) => `${k}: ${v}`) })))); toast(`${shownLeads().length} of ${LEADS.length} enquiries downloaded`); });
$('csv-file').addEventListener('change', async (e) => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const rows = parseCsv((await file.text()).replace(/^\ufeff/, '')), head = (rows[0] || []).map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  if (!head.includes('plot_no') || !head.includes('size')) { toast('The file needs plot_no and size columns. Download the blank template to get the layout.', true); return; }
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
  if (!await ask('Import these plots?', `${adds.length} new and ${upd.length} already in your list, which will be updated.${skipped ? ` Rows skipped because the plot number or size is missing: ${skipped}.` : ''}`, 'Import')) return;
  let n = 0; toast('Importing…');
  for (const o of adds) try { await api.addPlot(o); n++; } catch (err) { console.error(o.plot_no, err); }
  for (const [id, o] of upd) try { await api.patchPlot(id, o); n++; } catch (err) { console.error(o.plot_no, err); }
  toast(`${n} of ${adds.length + upd.length} plots imported`, n < adds.length + upd.length); refresh();
});

/* ---------- blog ---------- */
const BLOG = initBlog({ $, $$, ic, toast, fail, ask, menu, form, tabs, empty, when, day, iso, go, phone, cut, copy: copyText, api: () => api.blog, role: () => ROLE, view: () => view });

/* ---------- start ---------- */
async function enterApp() {
  $('nav-team').hidden = $('nav-web').hidden = ROLE !== 'owner'; $('my-role').textContent = ROLE === 'owner' ? 'Main admin' : 'Team member'; $('who').textContent = ME;
  $$('[data-my-ava]').forEach((a) => { a.textContent = initials(ME.split('@')[0]); });
  $('kpis').innerHTML = '<div class="sk" style="height:118px"></div>'.repeat(4); $('p-body').innerHTML = $('l-body').innerHTML = $('f-body').innerHTML = '<div class="sk" style="height:320px"></div>';
  $('v-login').hidden = true; $('v-app').hidden = false; go(location.hash.slice(1));
  if (ROLE === 'owner') api.team.list().then((t) => { TEAM = t; render(); }).catch(console.error); // names for "assigned to"
  await refresh();
  const poll = () => { if (!document.hidden && !pop && !$$('dialog[open]').length && !(document.activeElement && document.activeElement.matches('select'))) refresh(true); };
  setInterval(poll, 60000); document.addEventListener('visibilitychange', poll);
}
async function boot() {
  if (!D.LIVE) { api = demoApi(); ROLE = 'owner'; ME = 'main.admin@example.com'; $('mode').hidden = false; return enterApp(); }
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.121.0');
  const sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey); api = liveApi(sb); api.signOut = () => sb.auth.signOut();
  const login = (msg) => { $('login-err').textContent = msg || ''; $('v-app').hidden = true; $('v-login').hidden = false; };
  const enter = async (session) => {
    const { data: ok, error } = await sb.rpc('is_admin');
    if (error) return login('Could not reach the database. Please try again.');
    if (!ok) { await sb.auth.signOut(); return login('This account is not on the team list. Ask the main admin to add you.'); }
    ME = session.user.email.toLowerCase(); ROLE = (await sb.rpc('my_role')).data || 'member'; // before team.sql is run, everyone is a member
    sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { shut(pd); shut(ld); location.reload(); } });
    await enterApp();
  };
  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault(); $('login-err').textContent = ''; const f = new FormData(e.target), b = e.target.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Signing in…';
    const { data, error } = await sb.auth.signInWithPassword({ email: f.get('email').trim(), password: f.get('password') });
    if (error) login(error.status === 400 ? 'Email or password is not right.' : 'Could not sign in: ' + error.message); else await enter(data.session);
    b.disabled = false; b.textContent = 'Sign in';
  });
  const { data } = await sb.auth.getSession(); if (data.session) enter(data.session); else login();
}
boot().catch((e) => { fail('Could not start the CRM.')(e); });
