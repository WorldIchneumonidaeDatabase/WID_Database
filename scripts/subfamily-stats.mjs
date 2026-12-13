// Pre-computes the numbers shown on the Subfamilies page. Run after `npm run build`:
//
//   node scripts/subfamily-stats.mjs
//
// Counting live in the browser takes ~170 TaxonWorks requests (a minute or more), so the
// GitHub workflow runs this every night and on every push, and the page reads one small
// file: dist/data/subfamily-stats.json. Without that file (e.g. `npm run dev`) the page
// still counts live, as before.
//
// Data come from the TaxonWorks API with the public project token in config/api.yml.

import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const api = yaml.load(fs.readFileSync(path.join(root, 'config', 'api.yml'), 'utf8')) || {}
const API = String(api.url).replace(/\/$/, '')
const TOKEN = api.project_token

const FAMILY = 762910
const RANK = {
  subfamily: 'NomenclaturalRank::Iczn::FamilyGroup::Subfamily',
  genus: 'NomenclaturalRank::Iczn::GenusGroup::Genus',
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
}

function query(params) {
  const q = new URLSearchParams({ project_token: TOKEN })
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) v.forEach((x) => q.append(`${k}[]`, x))
    else q.append(k, v)
  }
  return q
}

// TaxonWorks can be slow or refuse bursts of requests: wait and try again
async function get(endpoint, params = {}, tries = 6) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${API}/${endpoint}?${query(params)}`, {
        headers: { Accept: 'application/json', 'User-Agent': 'WID-site-build (worldichneumonidae.com)' },
        signal: AbortSignal.timeout(120000)
      })
      if (!res.ok) throw new Error(`${endpoint}: HTTP ${res.status}`)
      return res
    } catch (e) {
      if (i >= tries) throw e
      console.warn(`retry ${i} – ${e.message}`)
      await new Promise((r) => setTimeout(r, 3000 * i))
    }
  }
}

// A count that still fails is left empty (null): the page counts that one live
let failed = 0
async function count(endpoint, params) {
  try {
    const res = await get(endpoint, { ...params, per: 1, page: 1 })
    const n = Number(res.headers.get('pagination-total'))
    return Number.isFinite(n) ? n : null
  } catch (e) {
    failed++
    console.warn(`gave up: ${e.message}`)
    return null
  }
}

async function pool(jobs, size = 6) {
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(size, jobs.length) }, async () => {
      while (i < jobs.length) await jobs[i++]()
    })
  )
}

try {
  const subfamilies = (await (await get('taxon_names', {
    taxon_name_id: [FAMILY], descendants: true, validity: true, rank: [RANK.subfamily], per: 500
  })).json()).filter((s) => s.parent_id === FAMILY)

  const otus = await (await get('otus', { taxon_name_id: subfamilies.map((s) => s.id), per: 500 })).json()

  const stats = {}
  for (const s of subfamilies) {
    stats[s.name] = {
      taxonNameId: s.id,
      author: s.cached_author_year || '',
      otuId: otus.find((o) => o.taxon_name_id === s.id)?.id || null
    }
  }

  const jobs = []
  for (const s of subfamilies) {
    const scope = { taxon_name_id: [s.id], descendants: true }
    const set = (key) => (n) => (stats[s.name][key] = n)
    jobs.push(() => count('taxon_names', { ...scope, validity: true, rank: [RANK.genus] }).then(set('genera')))
    jobs.push(() => count('taxon_names', { ...scope, validity: true, otus: true, rank: [RANK.species] }).then(set('species')))
    jobs.push(() => count('taxon_names', { ...scope, validity: true, otus: false, rank: [RANK.species] }).then(set('speciesNameOnly')))
    jobs.push(() => count('taxon_names', scope).then(set('names')))
    jobs.push(() => count('collection_objects', scope).then(set('specimens')))
    jobs.push(() => count('images', scope).then(set('images')))
  }
  await pool(jobs, 3)

  const out = path.join(root, 'dist', 'data')
  fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(path.join(out, 'subfamily-stats.json'), JSON.stringify({ generated: new Date().toISOString(), stats }))
  console.log(`subfamily-stats.json: ${subfamilies.length} subfamilies, ${jobs.length - failed}/${jobs.length} counts`)
} catch (e) {
  // Never break the deploy: without the file the page simply counts live
  console.error(`subfamily-stats: not written – ${e.stack || e.message}`)
}
