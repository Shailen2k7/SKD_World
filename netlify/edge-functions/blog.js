// Runs on Netlify when someone (or Google, WhatsApp, Facebook) opens the blog. It puts the article text, title and
// photo in the page before it is sent, so search results and link previews are right.
// If anything goes wrong here, the normal page is sent and js/blog.js loads the article in the browser instead.
import '../../js/blog-core.js';
const B = globalThis.SKDBlog;

async function settings(origin) {
  const env = globalThis.Netlify?.env, supabaseUrl = env?.get('SUPABASE_URL'), supabaseAnonKey = env?.get('SUPABASE_ANON_KEY');
  if (supabaseUrl && supabaseAnonKey) return { supabaseUrl, supabaseAnonKey };
  const t = await (await fetch(origin + '/js/config.js')).text(), v = (k) => (t.match(new RegExp(k + '\\s*:\\s*["\']([^"\']+)["\']')) || [])[1];
  return { supabaseUrl: v('supabaseUrl'), supabaseAnonKey: v('supabaseAnonKey') };
}
const put = (html, find, text) => html.replace(find, () => text); // a function, so $ signs in an article stay as they are
function inBody(html, id, inner, data) { // everything between the opening tag of #id and the end of its section
  const at = html.match(new RegExp(`<div[^>]*\\bid=["']?${id}["']?[^>]*>`, 'i')); if (!at) throw new Error('no #' + id);
  const from = at.index + at[0].length, rest = html.slice(from), end = rest.search(/<\/section>|<\/main>/i);
  return html.slice(0, from) + inner + '</div>' + put(rest.slice(end), /<\/main>/i, '</main>' + (data ? `<script>${data}</script>` : ''));
}

export default async (request, context) => {
  const { pathname, origin, searchParams, search, hostname } = new URL(request.url);
  if (/^(www\.)?skdindia\.com$/.test(hostname)) return new Response(null, { status: 301, headers: { location: B.SITE + pathname + search } }); // old domain
  if (pathname === '/blog-sitemap.xml') {
    const rows = await B.api(await settings(origin)).list(1000).catch(() => []);
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + rows.map((p) => `  <url><loc>${B.SITE}${B.esc(B.url(p.slug))}</loc><lastmod>${B.esc((p.updated_at > p.published_at ? p.updated_at : p.published_at).slice(0, 10))}</lastmod></url>\n`).join('') + '</urlset>\n',
    { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
  }
  const res = await context.next();
  if (request.method !== 'GET' || res.status !== 200 || !/text\/html/.test(res.headers.get('content-type') || '') || searchParams.has('cms') || searchParams.has('preview')) return res;
  const page = await res.text(), send = (html, status = 200) => { const h = new Headers(res.headers); ['content-length', 'etag', 'content-encoding'].forEach((k) => h.delete(k)); h.set('cache-control', 'public, max-age=0, must-revalidate'); return new Response(html, { status, headers: h }); };
  try {
    const api = B.api(await settings(origin)), slug = decodeURIComponent(pathname.replace(/^\/blog(\.html)?\/?/, '').replace(/\/$/, ''));
    if (!slug) {
      const rows = await api.list(); if (!rows.length || searchParams.has('topic')) return send(page);
      const s = B.split(rows);
      return send(inBody(page, 'bl-out', B.card(s.top, true) + (s.rest.length ? `<div class="bl-list">${s.rest.slice(0, 9).map((p) => B.card(p)).join('')}</div>` : ''), `window.SKD_POSTS=${B.json(rows)}`));
    }
    const p = /^[a-z0-9-]{1,90}$/.test(slug) ? await api.one(slug) : null;
    if (!p) return send(put(put(page, /<\/main>/i, '</main><script>window.SKD_POST=0</script>'), /<\/head>/i, '<meta name="robots" content="noindex"></head>'), 404);
    const more = B.related(p, await api.list(30).catch(() => [])), h = B.head(p);
    return send(put(put(inBody(page, 'post', B.article(p, more), ''), /<title>[\s\S]*?<\/title>/i, `<title>${B.esc(h.title)}</title>`), /<\/head>/i, h.html + '</head>'));
  } catch (e) { console.error(e); return send(page); }
};

export const config = { path: ['/blog', '/blog.html', '/blog/*', '/blog-sitemap.xml'], onError: 'bypass' };
