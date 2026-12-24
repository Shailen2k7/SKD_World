/* SKD Group: plot inventory data layer, shared by plots.html and admin.html.
   Live mode:  reads the `plots` table in Supabase (see supabase/schema.sql).
   Demo mode:  when js/config.js has no Supabase keys, plots are kept in this
               browser (localStorage), so the admin panel can be tried before going live. */
(function () {
  var cfg = window.SKD_CONFIG || {};
  var LIVE = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  var KEY = 'skd-plots-v1';
  var WA_NUMBER = '919091010909';

  function seedRow(sort, sector, no, size, price, registry, corner, park, facing, road, features) {
    return {
      id: 'seed-' + no.replace(/[^A-Za-z0-9]/g, ''), project: 'yamuna', sector: sector, location: '',
      plot_no: no, size: size, size_unit: 'sq m', price_cr: price, status: 'available',
      registry: registry, corner: corner, park_facing: park, facing: facing || '', road: road || '',
      features: features || [], photo_url: '', map_url: '', notes: '', featured: false,
      published: true, sort: sort, updated_at: '2026-12-15T09:00:00Z'
    };
  }
  var SEED = [
    seedRow(10, '22D', 'B/247', 120, 1.17, 'registered', false, false),
    seedRow(20, '16', 'D/45', 120, 1.15, 'registered', false, false, 'North'),
    seedRow(30, '17', 'C/1245', 120, 1.15, 'registered', false, false, 'North'),
    seedRow(40, '20', 'N/501', 300, 1.88, 'registered', false, false),
    seedRow(50, '20', 'K/566', 300, 1.88, 'unregistered', false, false, 'North'),
    seedRow(60, '20', 'O/305', 300, 2.15, 'unregistered', true, false),
    seedRow(70, '20', 'F/634', 300, 2.15, 'registered', false, false),
    seedRow(80, '20', 'H/77', 300, 1.86, 'unregistered', false, false),
    seedRow(90, '20', 'H/04', 300, 2.00, '', false, false, 'North-west', '', ['Green belt at back']),
    seedRow(100, '18', '7C/263', 300, 2.40, '', true, true),
    seedRow(110, '18', '6D/233', 300, 2.40, '', true, true),
    seedRow(120, '18', '5D/260', 300, 2.18, 'unregistered', false, false),
    seedRow(130, '18', '1A/201', 300, 2.15, '', false, false, 'North', '18 m'),
    seedRow(140, '18', '3A/188', 300, 2.12, 'registered', false, false),
    seedRow(150, '18', '7D/604', 120, 1.26, 'registered', false, false),
    seedRow(160, '18', '3A/331', 300, 2.12, 'registered', false, false)
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function norm(p) {
    p = p || {};
    return {
      id: String(p.id || ''), project: p.project === 'anandvan' ? 'anandvan' : 'yamuna',
      sector: p.sector || '', location: p.location || '', plot_no: p.plot_no || '',
      size: +p.size || 0, size_unit: p.size_unit === 'sq yd' ? 'sq yd' : 'sq m',
      price_cr: (p.price_cr === null || p.price_cr === '' || p.price_cr === undefined || isNaN(+p.price_cr)) ? null : +p.price_cr,
      status: ['available', 'on_hold', 'sold'].indexOf(p.status) > -1 ? p.status : 'available',
      registry: ['registered', 'unregistered'].indexOf(p.registry) > -1 ? p.registry : '',
      corner: !!p.corner, park_facing: !!p.park_facing, facing: p.facing || '', road: p.road || '',
      features: Array.isArray(p.features) ? p.features.filter(Boolean) : [],
      photo_url: p.photo_url || '', map_url: p.map_url || '', notes: p.notes || '',
      featured: !!p.featured, published: p.published !== false, sort: +p.sort || 100,
      updated_at: p.updated_at || p.created_at || ''
    };
  }

  function loadDemo() {
    try { var s = localStorage.getItem(KEY); if (s) return JSON.parse(s).map(norm); } catch (e) {}
    return SEED.map(clone).map(norm);
  }
  function saveDemo(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

  function sortList(list) {
    return list.sort(function (a, b) { return (b.featured - a.featured) || (a.sort - b.sort) || String(a.plot_no).localeCompare(String(b.plot_no)); });
  }

  /* Plots customers may see (published, and not sold unless asked). */
  function listPublic() {
    if (LIVE) {
      var url = cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/plots?select=*&published=eq.true&order=featured.desc,sort.asc';
      return fetch(url, { headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey } })
        .then(function (r) { if (!r.ok) throw new Error('plots ' + r.status); return r.json(); })
        .then(function (rows) { return sortList(rows.map(norm)); })
        .catch(function () { return sortList(SEED.map(clone).map(norm)); });
    }
    return Promise.resolve(sortList(loadDemo().filter(function (p) { return p.published; })));
  }

  /* ---------- formatting helpers ---------- */
  var inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  function sqm(p) { return p.size_unit === 'sq yd' ? p.size / 1.19599 : p.size; }
  function sqyd(p) { return p.size_unit === 'sq yd' ? p.size : p.size * 1.19599; }
  function sizeMain(p) { return trim(p.size) + ' ' + p.size_unit; }
  function sizeAlt(p) { return p.size_unit === 'sq yd' ? Math.round(sqm(p)) + ' sq m' : Math.round(sqyd(p)) + ' sq yd'; }
  function trim(n) { return (+n).toFixed(2).replace(/\.?0+$/, ''); }
  function price(p) {
    if (p.price_cr === null) return 'Price on request';
    return p.price_cr >= 1 ? '₹' + (+p.price_cr).toFixed(2) + ' Cr' : '₹' + inr0.format(Math.round(p.price_cr * 100)) + ' Lakh';
  }
  function rate(p) {
    if (p.price_cr === null || !sqyd(p)) return '';
    return '₹' + inr0.format(Math.round(p.price_cr * 1e7 / sqyd(p) / 100) * 100);
  }
  function place(p) {
    if (p.location) return p.location;
    if (p.project === 'anandvan') return 'SKD Anandvan, Dholera';
    return p.sector ? 'Sector ' + p.sector + ', YEIDA' : 'Yamuna Expressway';
  }
  function title(p) { return 'Plot ' + p.plot_no; }
  function tags(p) {
    var t = [];
    if (p.corner) t.push('Corner');
    if (p.park_facing) t.push('Park facing');
    if (p.facing) t.push(p.facing + ' facing');
    if (p.road) t.push(p.road + ' road');
    return t.concat(p.features);
  }
  function link(p) {
    var h = location.hostname || '';
    if (!/^https?:$/.test(location.protocol) || /localhost|127\.0\.0\.1|claudeusercontent|claude\.ai/.test(h)) return '';
    var base = location.origin + location.pathname.replace(/[^/]*$/, '');
    return base ? base + 'plots.html?plot=' + encodeURIComponent(p.id) : '';
  }
  function waText(p) {
    var lines = ['Hello SKD Group, I am interested in this plot:', '',
      '• ' + title(p) + ', ' + place(p),
      '• ' + sizeMain(p) + ' (' + sizeAlt(p) + ')'];
    var t = tags(p); if (t.length) lines.push('• ' + t.join(', '));
    if (p.registry) lines.push('• ' + (p.registry === 'registered' ? 'Registered' : 'Unregistered'));
    lines.push('• Price: ' + price(p));
    var l = link(p); if (l) lines.push('', l);
    lines.push('', 'Please share the details and a time for a site visit.');
    return lines.join('\n');
  }
  function waUrl(text) { return 'https://wa.me/' + (window.SKD_CMS ? window.SKD_CMS.wa() : WA_NUMBER) + '?text=' + encodeURIComponent(text); }

  window.SKDPlots = {
    LIVE: LIVE, KEY: KEY, SEED: SEED, WA_NUMBER: WA_NUMBER,
    norm: norm, loadDemo: loadDemo, saveDemo: saveDemo, listPublic: listPublic, sortList: sortList,
    fmt: { sqm: sqm, sqyd: sqyd, sizeMain: sizeMain, sizeAlt: sizeAlt, price: price, rate: rate, place: place, title: title, tags: tags, link: link, waText: waText, waUrl: waUrl, trim: trim }
  };
})();
