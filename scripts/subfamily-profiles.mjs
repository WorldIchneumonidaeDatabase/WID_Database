// Builds one small profile file per subfamily for the "Subfamily at a glance" panel
// on subfamily pages. Run after `npm run build` (the GitHub workflow does it every night):
//
//   node scripts/subfamily-profiles.mjs
//
// Writes dist/data/subfamilies/<taxon name id>.json with:
//   timeline   – valid species described per decade, and the most prolific authors
//   regions    – species recorded per continent (TDWG regions), from asserted distributions
//   keyWorks   – the works in which most of the valid species were described
//   recentDescribed / recentAdded – newest species by year of description / by date entered in WID
//   fossils    – fossil species
// Data come from the TaxonWorks API with the public project token in config/api.yml.
// A subfamily that fails is skipped (its panel shows nothing); the deploy is never stopped.

import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const api = yaml.load(fs.readFileSync(path.join(root, 'config', 'api.yml'), 'utf8')) || {}
const API = String(api.url).replace(/\/$/, '')
const TOKEN = api.project_token
const REGIONS = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'tdwg-regions.json'), 'utf8'))

const FAMILY = 762910
const RANK = {
  subfamily: 'NomenclaturalRank::Iczn::FamilyGroup::Subfamily',
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
}
const FOSSIL = 'TaxonNameClassification::Iczn::Fossil'
const REGION_NAMES = {
  1: 'Europe',
  2: 'Africa',
  3: 'Temperate Asia',
  4: 'Tropical Asia',
  5: 'Australasia',
  6: 'Pacific',
  7: 'North America',
  8: 'South & Central America'
}

function query(params) {
  const q = new URLSearchParams({ project_token: TOKEN })
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) v.forEach((x) => q.append(`${k}[]`, x))
    else if (v !== undefined) q.append(k, v)
  }
  return q
}

async function get(endpoint, params = {}, tries = 6) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${API}/${endpoint}?${query(params)}`, {
        headers: { Accept: 'application/json', 'User-Agent': 'WID-site-build (worldichneumonidae.com)' },
        signal: AbortSignal.timeout(180000)
      })
      if (!res.ok) throw new Error(`${endpoint}: HTTP ${res.status}`)
      return res
    } catch (e) {
      if (i >= tries) throw e
      await new Promise((r) => setTimeout(r, 3000 * i))
    }
  }
}

async function getAll(endpoint, params = {}, per = 2000) {
  const out = []
  for (let page = 1; ; page++) {
    const res = await get(endpoint, { ...params, per, page })
    const rows = await res.json()
    out.push(...rows)
    const total = Number(res.headers.get('pagination-total')) || 0
    if (!rows.length || out.length >= total) break
  }
  return out
}

const plain = (s) =>
  String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
const norm = (s) => plain(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z& ]/g, '').trim()

// Continent (TDWG level 1) of a geographic area: TDWG code, ISO country code or country name
const level0Region = new Map()
function regionOf(shape) {
  if (!shape) return null
  if (shape.tdwgID && /^[1-9]/.test(shape.tdwgID)) return Number(shape.tdwgID[0])
  if (shape.iso_3166_a2 && REGIONS.iso[shape.iso_3166_a2]) return REGIONS.iso[shape.iso_3166_a2]
  const byName = REGIONS.names[String(shape.name || '').toLowerCase()]
  if (byName) return byName
  if (shape.level0_id && level0Region.has(shape.level0_id)) return level0Region.get(shape.level0_id)
  return null
}

async function profile(sub) {
  const scope = { taxon_name_id: [sub.id], descendants: true }

  // Valid species
  const species = await getAll('taxon_names', { ...scope, validity: true, rank: [RANK.species] })

  // Timeline: per decade, and authors (each person of "Gauld & Mitchell" counts)
  const decades = {}
  const authors = {}
  for (const s of species) {
    if (s.year) decades[Math.floor(s.year / 10) * 10] = (decades[Math.floor(s.year / 10) * 10] || 0) + 1
    String(s.cached_author || '')
      .split(/\s*(?:&|,|\band\b)\s*/)
      .map((a) => a.trim())
      .filter((a) => a && a.length > 1)
      .forEach((a) => (authors[a] = (authors[a] || 0) + 1))
  }
  const timeline = {
    decades: Object.entries(decades).map(([d, n]) => ({ decade: Number(d), count: n })).sort((a, b) => a.decade - b.decade),
    authors: Object.entries(authors).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, count]) => ({ name, count }))
  }

  // Key works: author + year with most species described, matched to a reference
  const works = {}
  for (const s of species) {
    if (!s.year || !s.cached_author) continue
    const k = `${s.cached_author}|${s.year}`
    works[k] = (works[k] || 0) + 1
  }
  const top = Object.entries(works).sort((a, b) => b[1] - a[1]).slice(0, 6).filter(([, n]) => n > 1)
  let sources = []
  if (top.length) {
    try {
      sources = await getAll('sources', scope, 1000)
    } catch {
      sources = []
    }
  }
  const keyWorks = top.map(([k, count]) => {
    const [author, year] = k.split('|')
    const matches = sources.filter((src) => String(src.year) === year && norm(src.cached_author_string) === norm(author))
    const src = matches[0]
    return {
      author,
      year: Number(year),
      count,
      sourceId: src?.id || null,
      citation: matches.length === 1 ? plain(src.cached) : '',
      doi: matches.length === 1 ? src.doi || '' : ''
    }
  })

  // Newest species (by year described, and by date entered in WID), with their pages
  const byYear = [...species].filter((s) => s.year).sort((a, b) => b.year - a.year || b.id - a.id).slice(0, 5)
  // "Recently added" = newest species pages (curated), not names imported from checklists
  const curated = await getAll('taxon_names', { ...scope, validity: true, otus: true, rank: [RANK.species] })
  const byAdded = curated.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5)
  const ids = [...new Set([...byYear, ...byAdded].map((s) => s.id))]
  const otus = ids.length ? await getAll('otus', { taxon_name_id: ids }) : []
  const otuOf = (id) => otus.find((o) => o.taxon_name_id === id)?.id || null
  const card = (s) => ({
    id: s.id,
    html: s.cached_html || s.cached,
    author: s.cached_author_year || '',
    year: s.year || null,
    added: s.created_at ? s.created_at.slice(0, 10) : null,
    otuId: otuOf(s.id)
  })

  // Fossils
  const fossilRows = await getAll('taxon_names', { ...scope, validity: true, rank: [RANK.species], taxon_name_classification: [FOSSIL] })
  const fossils = {
    count: fossilRows.length,
    species: fossilRows.sort((a, b) => (a.year || 0) - (b.year || 0)).slice(0, 8).map(card)
  }

  // Regions: distinct OTUs (species) recorded per continent
  let regions = []
  try {
    const ads = await getAll('asserted_distributions', { ...scope, embed: ['shape'], extend: ['shape'] }, 2000)
    for (const a of ads) {
      const sh = a.asserted_distribution_shape
      if (sh && sh.id === sh.level0_id) {
        const r = regionOf({ ...sh, level0_id: null })
        if (r) level0Region.set(sh.id, r)
      }
    }
    const per = {}
    for (const a of ads) {
      if (a.is_absent) continue
      const r = regionOf(a.asserted_distribution_shape)
      if (!r) continue
      ;(per[r] ||= new Set()).add(a.asserted_distribution_object_id)
    }
    regions = Object.entries(per)
      .map(([r, set]) => ({ code: Number(r), name: REGION_NAMES[r], count: set.size }))
      .sort((a, b) => b.count - a.count)
  } catch (e) {
    console.warn(`${sub.name}: regions skipped – ${e.message}`)
  }

  return {
    generated: new Date().toISOString(),
    name: sub.name,
    taxonNameId: sub.id,
    species: species.length,
    timeline,
    regions,
    keyWorks,
    recentDescribed: byYear.map(card),
    recentAdded: byAdded.map(card),
    fossils
  }
}

try {
  const subs = (await getAll('taxon_names', { taxon_name_id: [FAMILY], descendants: true, validity: true, rank: [RANK.subfamily] }, 500)).filter(
    (s) => s.parent_id === FAMILY
  )
  const out = path.join(root, 'dist', 'data', 'subfamilies')
  fs.mkdirSync(out, { recursive: true })
  let ok = 0
  // largest last, so a slow one does not hold up the others
  for (const sub of subs) {
    try {
      const p = await profile(sub)
      fs.writeFileSync(path.join(out, `${sub.id}.json`), JSON.stringify(p))
      ok++
    } catch (e) {
      console.warn(`${sub.name}: skipped – ${e.message}`)
    }
  }
  console.log(`subfamily profiles: ${ok}/${subs.length} written`)
} catch (e) {
  console.error(`subfamily-profiles: not written – ${e.stack || e.message}`)
}
