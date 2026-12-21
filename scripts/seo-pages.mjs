// Makes a TaxonPages site visible to search engines. Run after `npm run build`:
//
//   node scripts/seo-pages.mjs
//
// The site is a single-page app, so without this search engines only see the home page.
// This script writes, inside dist/:
//   - one small HTML page per taxon (dist/otus/<id>/overview/index.html) with the taxon's
//     own title, description and canonical address;
//   - one per identification key (dist/key/<id>/index.html);
//   - the same for the fixed pages (files in pages/, keys, news and config/seo.yml page_titles) and, if set in
//     config/seo.yml, for extra pages such as genus profiles;
//   - 404.html, so any other address still opens the site;
//   - sitemap.xml (every address) and robots.txt (points to the sitemap).
// Opened in a browser, every page loads the normal site, so visitors see no difference.
//
// Data come from the TaxonWorks API with the public project token in config/api.yml.
// Nothing is written to the repository; only dist/ (the published site) changes.
//
// Optional config/seo.yml:
//   keys_description: text for the /keys page
//   genus_pages:                      # e.g. SoI genus profiles at /taxa/<Genus>
//     path: /taxa/{name}/
//     root_taxon_name_id: 1095229     # genera below this taxon name
//     title: '{name} - genus profile'

import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const dist = path.join(root, 'dist')
const readYaml = (f) => {
  const file = path.join(root, 'config', f)
  return fs.existsSync(file) ? yaml.load(fs.readFileSync(file, 'utf8')) || {} : {}
}

const api = readYaml('api.yml')
const project = readYaml('project.yml')
const seo = readYaml('seo.yml')
const API = String(api.url).replace(/\/$/, '')
const TOKEN = api.project_token
const SITE = ('https://' + String(project.project_url || '').replace(/^https?:\/\//, '')).replace(/\/$/, '')
const NAME = project.project_name || 'TaxonPages'

async function getAll(endpoint, params = {}) {
  const out = []
  for (let page = 1; ; page++) {
    const q = new URLSearchParams({ ...params, per: 5000, page, project_token: TOKEN })
    const res = await fetch(`${API}/${endpoint}?${q}`)
    if (!res.ok) throw new Error(`${endpoint}: HTTP ${res.status}`)
    const rows = await res.json()
    out.push(...rows)
    const total = Number(res.headers.get('pagination-total')) || 0
    if (!rows.length || out.length >= total) break
  }
  return out
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const strip = (html) =>
  String(html || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

// Set (or add) a tag in <head>
function setHead(html, re, tag) {
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`)
}

// index.html with a page's own title/description/address, plus a short text block for
// crawlers that do not run JavaScript (removed as soon as the page runs)
function page({ urlPath, title, description, heading, image, type }) {
  const url = SITE + urlPath
  let html = template
  html = setHead(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  html = setHead(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(description)}" />`)
  html = setHead(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`)
  html = setHead(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(description)}" />`)
  html = setHead(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}" />`)
  html = setHead(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}" />`)
  if (image) {
    // own share image (e.g. a news cover): drop the default size, which belongs to the default image
    html = setHead(html, /<meta property="og:image" [^>]*>/, `<meta property="og:image" content="${esc(image)}" />`)
    html = html.replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
    html = setHead(html, /<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${esc(image)}" />`)
    html = setHead(html, /<meta name="twitter:card"[^>]*>/, `<meta name="twitter:card" content="summary_large_image" />`)
  }
  if (type) html = setHead(html, /<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${esc(type)}" />`)
  if (heading) {
    const block =
      `<div id="seo-static"><h1>${esc(heading)}</h1><p>${esc(description)}</p></div>` +
      `<script>document.getElementById('seo-static').remove()</script>`
    html = html.replace('<div id="app"></div>', `${block}<div id="app"></div>`)
  }
  return html
}

const urls = [`${SITE}/`]
function write(urlPath, html) {
  const dir = path.join(dist, urlPath)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html)
  urls.push(SITE + urlPath)
}

const t0 = Date.now()
const [otus, names, keys] = await Promise.all([getAll('otus'), getAll('taxon_names'), getAll('leads').catch(() => [])])
const byName = new Map(names.map((n) => [n.id, n]))

// Taxon pages
let nTaxa = 0
for (const o of otus) {
  const tn = byName.get(o.taxon_name_id)
  const full = tn ? [tn.cached, tn.cached_author_year].filter(Boolean).join(' ') : o.name || strip(o.object_tag)
  if (!full) continue
  const parent = tn && byName.get(tn.parent_id)
  const description = [
    `${full}${tn?.rank ? ` (${tn.rank})` : ''}`,
    parent ? `in ${parent.cached}` : '',
    `— nomenclature, references, distribution, specimens and images in ${NAME}.`
  ]
    .filter(Boolean)
    .join(' ')
  const urlPath = `/otus/${o.id}/overview/`
  write(urlPath, page({ urlPath, title: `${tn?.cached || full} - ${NAME}`, description, heading: full }))
  nTaxa++
}

// Identification keys
let nKeys = 0
for (const key of keys) {
  if (!key.text) continue
  let citation = ''
  try {
    const res = await fetch(`${API}/leads/key/${key.id}?project_token=${TOKEN}`)
    if (res.ok) citation = strip((await res.json())?.metadata?.origin_citation)
  } catch {}
  const counts = [key.couplets_count ? `${key.couplets_count} couplets` : '', key.otus_count ? `${key.otus_count} taxa` : '']
    .filter(Boolean)
    .join(', ')
  const title = strip(key.text)
  const description = [
    `${title}: interactive identification key${counts ? ` (${counts})` : ''} in ${NAME}.`,
    strip(key.description).length > 20 ? strip(key.description) : '',
    citation ? `From: ${citation}` : ''
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 300)
  const urlPath = `/key/${key.id}/`
  write(urlPath, page({ urlPath, title: `${title} - ${NAME}`, description, heading: title }))
  nKeys++
}

// News posts (/news/<id>): own title, summary and share image (the post's first image)
let nNews = 0
const newsItems = await getAll('news').catch(() => [])
for (const n of newsItems) {
  const md = String(n.body || '')
  let firstImage = (md.match(/!\[[^\]]*\]\((https?:[^)\s]+)/) || [])[1]
  // a transparent graphic makes a poor share preview: use <name>-og.jpg next to it if the site has one
  if (firstImage && /\.(png|svg)(\?|$)/i.test(firstImage)) {
    const u = new URL(firstImage)
    const og = u.pathname.replace(/\.(png|svg)$/i, '-og.jpg')
    if (fs.existsSync(path.join(root, 'public', og))) firstImage = u.origin + og
  }
  const text = strip(String(n.body_html || '').replace(/<\/(h[1-6]|p|li|blockquote)>/gi, '. ').replace(/<[^>]+>/g, ' ').replace(/(\.\s*){2,}/g, '. ')).replace(/^[.\s]+/, '').replace(/\s+([.,;:])/g, '$1')
    .replace(/^\s*/, '')
    .slice(0, 400)
  const description = (text.length > 200 ? text.slice(0, 200).replace(/\s+\S*$/, '') + '…' : text) || `${n.title} — ${NAME}`
  const urlPath = `/news/${n.id}/`
  write(urlPath, page({ urlPath, title: `${n.title} - ${NAME}`, description, heading: n.title, image: firstImage, type: 'article' }))
  nNews++
}

// RSS feed of the news (dist/news.xml): newest first, with summary and link
{
  const cdata = (t) => `<![CDATA[${String(t).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`
  const items = [...newsItems]
    .sort((a, b) => new Date(b.display_start || b.created_at) - new Date(a.display_start || a.created_at))
    .slice(0, 30)
    .map((n) => {
      const link = `${SITE}/news/${n.id}/`
      const date = new Date(n.display_start || n.created_at).toUTCString()
      const summary = strip(String(n.body_html || '').replace(/<\/(h[1-6]|p|li|blockquote)>/gi, '. ').replace(/<[^>]+>/g, ' ').replace(/(\.\s*){2,}/g, '. '))
        .replace(/^[.\s]+/, '')
        .replace(/\s+([.,;:])/g, '$1')
      const short = summary.length > 400 ? summary.slice(0, 400).replace(/\s+\S*$/, '') + '…' : summary
      return [
        '    <item>',
        `      <title>${esc(n.title)}</title>`,
        `      <link>${esc(link)}</link>`,
        `      <guid isPermaLink="true">${esc(link)}</guid>`,
        `      <pubDate>${date}</pubDate>`,
        n.creator ? `      <dc:creator>${esc(n.creator)}</dc:creator>` : '',
        `      <description>${esc(short)}</description>`,
        n.body_html ? `      <content:encoded>${cdata(n.body_html)}</content:encoded>` : '',
        '    </item>'
      ]
        .filter(Boolean)
        .join('\n')
    })
  const rss = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${esc(NAME)} – News</title>`,
    `    <link>${esc(SITE)}/news/</link>`,
    `    <atom:link href="${esc(SITE)}/news.xml" rel="self" type="application/rss+xml" />`,
    `    <description>${esc(`Project updates and announcements from the ${NAME}.`)}</description>`,
    '    <language>en</language>',
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    `    <image><url>${esc(SITE)}/images/wid-logo.png</url><title>${esc(NAME)} – News</title><link>${esc(SITE)}/news/</link></image>`,
    ...items,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n')
  fs.writeFileSync(path.join(dist, 'news.xml'), rss)
}

// Extra pages from config/seo.yml (e.g. genus profiles)
let nExtra = 0
if (seo.genus_pages?.path && seo.genus_pages?.root_taxon_name_id) {
  const g = seo.genus_pages
  const genera = await getAll('taxon_names', { taxon_name_id: g.root_taxon_name_id, descendants: true, validity: true, 'rank[]': 'NomenclaturalRank::Iczn::GenusGroup::Genus' }).catch(() => [])
  for (const tn of genera) {
    if (tn.rank !== 'genus' || !tn.cached) continue
    const title = (g.title || '{name}').replaceAll('{name}', tn.cached)
    const description = `${tn.cached} ${tn.cached_author_year || ''}`.trim() + ` — genus profile in ${NAME}: species, distribution, biology and identification.`
    const urlPath = g.path.replaceAll('{name}', encodeURIComponent(tn.cached))
    write(urlPath, page({ urlPath, title: `${title} - ${NAME}`, description, heading: tn.cached }))
    nExtra++
  }
}

// Fixed pages: files in pages/ (top level and folders with index.vue), keys and news,
// plus every address in config/seo.yml → page_titles (e.g. the bibliography search)
const pagesDir = path.join(root, 'pages')
const titles = seo.page_titles || {}
const fixed = new Set(['/keys', '/news', ...Object.keys(titles).map((k) => '/' + k.replace(/^\/|\/$/g, ''))])
for (const f of fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir, { withFileTypes: true }) : []) {
  if (f.isFile() && /\.(vue|md)$/.test(f.name)) fixed.add('/' + f.name.replace(/\.(vue|md)$/, ''))
  if (f.isDirectory() && f.name !== 'components' && fs.existsSync(path.join(pagesDir, f.name, 'index.vue'))) fixed.add('/' + f.name)
}
fixed.delete('/home')
fixed.delete('/index')
const titleOf = (p) => Object.entries(titles).find(([k]) => k.replace(/\/$/, '').toLowerCase() === p.toLowerCase())?.[1]
for (const p of fixed) {
  const label = titleOf(p) || cap(p.split('/').pop().replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'))
  const isKeys = p === '/keys'
  const title = `${label} - ${NAME}`
  const description = isKeys ? seo.keys_description || `Identification keys in ${NAME}: interactive dichotomous keys to genera and species.` : `${label} — ${NAME}`
  const html = page({ urlPath: `${p}/`, title, description })
  if (p === '/impact') {
    // internal page: reachable, but not in the sitemap
    fs.mkdirSync(path.join(dist, p), { recursive: true })
    fs.writeFileSync(path.join(dist, p, 'index.html'), html)
  } else write(`${p}/`, html)
}

// Subfamily overview pages (/subfamilies/<Name>), for every valid subfamily directly under
// the family set in config/seo.yml → subfamily_pages.family_taxon_name_id
let nSub = 0
const famId = seo.subfamily_pages?.family_taxon_name_id
if (famId) {
  for (const n of names) {
    if (n.parent_id !== famId || n.rank !== 'subfamily' || n.cached_valid_taxon_name_id !== n.id) continue
    const full = [n.cached, n.cached_author_year].filter(Boolean).join(' ')
    write(
      `/subfamilies/${n.cached}/`,
      page({
        urlPath: `/subfamilies/${n.cached}/`,
        title: `${n.cached} – subfamily overview - ${NAME}`,
        description: `${full}: overview in ${NAME} – place in the family tree, species described over time, distribution, hosts, key works and newest species.`,
        heading: `${n.cached} (subfamily)`
      })
    )
    nSub++
  }
}

// Any other address opens the app
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'))

// The home page itself gets its canonical address too (404.html keeps the plain
// template: the site sets the right canonical address when it runs)
fs.writeFileSync(path.join(dist, 'index.html'), setHead(template, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(SITE + '/')}" />`))

// Sitemap + robots
const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n'
)
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

console.log(
  `SEO pages: ${nTaxa} taxa, ${nKeys} keys, ${nNews} news, ${nExtra} extra, ${nSub} subfamily overviews, ${fixed.size} fixed; sitemap with ${urls.length} addresses (${((Date.now() - t0) / 1000).toFixed(1)} s)`
)
