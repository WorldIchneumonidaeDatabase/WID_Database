// Makes WID visible to search engines. Run after `npm run build`:
//
//   node scripts/seo-pages.mjs
//
// The site is a single-page app, so without this Google only sees the home page.
// This script writes, inside dist/:
//   - one small HTML page per taxon (dist/otus/<id>/overview/index.html) with the
//     taxon's own title, description and canonical address. Opened in a browser it
//     loads the normal WID app, so visitors see nothing different.
//   - the same for the fixed pages (about, cite, keys, news...)
//   - 404.html, so any other address (e.g. a key or a news item) still opens the app
//   - sitemap.xml, listing every page for Google
//
// Data comes from the TaxonWorks API with the public project token in config/api.yml.
// Nothing is written to the repository; only dist/ (the published site) changes.

import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const dist = path.join(root, 'dist')
const readYaml = (f) => yaml.load(fs.readFileSync(path.join(root, 'config', f), 'utf8')) || {}

const api = readYaml('api.yml')
const project = readYaml('project.yml')
const API = String(api.url).replace(/\/$/, '')
const TOKEN = api.project_token
const SITE = String(project.project_url || 'https://worldichneumonidae.com').replace(/\/$/, '')
const NAME = project.project_name || 'World Ichneumonidae Database (WID)'

// Fixed pages of the site (files in pages/ and module routes without an id)
const STATIC = ['about', 'cite', 'help', 'taxonomy', 'subfamilies', 'recenttaxa', 'RecentReferences', 'announcements', 'Acaenitinae', 'keys', 'news']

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

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

// Fills the head of index.html with a page's own title/description/address, and adds a
// short text block that non-JavaScript crawlers can read (removed as soon as the page runs).
function page({ urlPath, title, description, heading, text }) {
  const url = SITE + urlPath
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${esc(url)}$2`)
    .replace('</head>', `  <link rel="canonical" href="${esc(url)}" />\n  </head>`)
  if (heading) {
    const block =
      `<div id="wid-static"><h1>${esc(heading)}</h1><p>${esc(text || description)}</p></div>` +
      `<script>document.getElementById('wid-static').remove()</script>`
    html = html.replace('<div id="app"></div>', `${block}<div id="app"></div>`)
  }
  return html
}

function write(urlPath, html) {
  const dir = path.join(dist, urlPath)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html)
}

const t0 = Date.now()
const [otus, names] = await Promise.all([getAll('otus'), getAll('taxon_names')])
const byName = new Map(names.map((n) => [n.id, n]))

const urls = [`${SITE}/`]

// Taxon pages
let n = 0
for (const o of otus) {
  const tn = byName.get(o.taxon_name_id)
  const full = tn ? [tn.cached, tn.cached_author_year].filter(Boolean).join(' ') : o.name || strip(o.object_tag)
  if (!full) continue
  const plain = tn?.cached || full
  const parent = tn && byName.get(tn.parent_id)
  const rank = tn?.rank
  const description = [
    `${full}${rank ? ` (${rank})` : ''}`,
    parent ? `in ${parent.cached}` : '',
    '— nomenclature, references, distribution, specimens and images in the World Ichneumonidae Database.'
  ]
    .filter(Boolean)
    .join(' ')
  const urlPath = `/otus/${o.id}/overview/`
  write(urlPath, page({ urlPath, title: `${plain} - ${NAME}`, description, heading: full, text: description }))
  urls.push(SITE + urlPath)
  n++
}

// Identification keys (dichotomous keys built in TaxonWorks), at /key/<id>/
let k = 0
const keys = await getAll('leads').catch(() => [])
for (const key of keys) {
  if (!key.text) continue
  let citation = ''
  try {
    const res = await fetch(`${API}/leads/key/${key.id}?project_token=${TOKEN}`)
    if (res.ok) citation = strip((await res.json())?.metadata?.origin_citation)
  } catch {}
  const counts = [
    key.couplets_count ? `${key.couplets_count} couplets` : '',
    key.otus_count ? `${key.otus_count} taxa` : ''
  ].filter(Boolean).join(', ')
  const description = [
    `${key.text}: interactive identification key${counts ? ` (${counts})` : ''} in the World Ichneumonidae Database.`,
    strip(key.description),
    citation ? `From: ${citation}` : ''
  ].filter(Boolean).join(' ').slice(0, 300)
  const urlPath = `/key/${key.id}/`
  write(urlPath, page({ urlPath, title: `${key.text} - ${NAME}`, description, heading: key.text, text: description }))
  urls.push(SITE + urlPath)
  k++
}

// Fixed pages
for (const p of STATIC) {
  const urlPath = `/${p}/`
  const label = p.replace(/([a-z])([A-Z])/g, '$1 $2')
  const Label = label.charAt(0).toUpperCase() + label.slice(1)
  const description =
    p === 'keys'
      ? 'Identification keys to Darwin wasps (Hymenoptera, Ichneumonidae): interactive dichotomous keys to subfamilies, genera and species in the World Ichneumonidae Database.'
      : `${Label} — ${NAME}`
  write(urlPath, page({ urlPath, title: p === 'keys' ? `Identification keys - ${NAME}` : `${Label} - ${NAME}`, description }))
  urls.push(SITE + urlPath)
}

// Any other address opens the app
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'))

// Sitemap + robots
const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n'
)
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

console.log(`SEO pages: ${n} taxa, ${k} keys, ${STATIC.length} fixed pages, sitemap with ${urls.length} addresses (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
