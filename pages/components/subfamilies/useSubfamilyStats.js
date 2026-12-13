import { ref } from 'vue'
import { makeAPIRequest } from '@/utils/request'

// Root of the classification in TaxonWorks (Ichneumonidae)
export const FAMILY_TAXON_NAME_ID = 762910

const RANK = {
  subfamily: 'NomenclaturalRank::Iczn::FamilyGroup::Subfamily',
  genus: 'NomenclaturalRank::Iczn::GenusGroup::Genus',
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
}

const CACHE_KEY = 'wid-subfamily-stats-v3'
const CACHE_TTL = 1000 * 60 * 30 // 30 minutes (live counting only)

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const { time, data } = JSON.parse(raw)
    return Date.now() - time < CACHE_TTL ? data : null
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), data }))
  } catch {
    // storage unavailable — ignore
  }
}

async function count(url, params) {
  const { headers } = await makeAPIRequest.get(url, {
    params: { ...params, per: 1, page: 1 }
  })
  const n = Number(headers['pagination-total'])
  return Number.isFinite(n) ? n : null
}

// Run async jobs with limited concurrency so we don't flood the API
async function pool(jobs, size = 6) {
  const results = new Array(jobs.length)
  let i = 0
  async function worker() {
    while (i < jobs.length) {
      const idx = i++
      try {
        results[idx] = await jobs[idx]()
      } catch {
        results[idx] = null
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, worker))
  return results
}

/**
 * Live per-subfamily numbers from TaxonWorks.
 * stats.value = { [subfamilyName]: { taxonNameId, otuId, author, genera, species, speciesNameOnly, names, specimens, images } }
 * species = valid species with an OTU (curated); speciesNameOnly = valid species without one
 */
export function useSubfamilyStats() {
  const stats = ref({})
  const loading = ref(true)
  const error = ref(false)
  // When the counts were made: the nightly file's date, or now for live counts
  const generated = ref(null)

  // The nightly build writes every count into one file (scripts/subfamily-stats.mjs)
  async function loadFile() {
    try {
      const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
      const res = await fetch(`${base}data/subfamily-stats.json`, { cache: 'no-cache' })
      if (!res.ok) return false
      const data = await res.json()
      if (!data?.stats || !Object.keys(data.stats).length) return false
      stats.value = data.stats
      generated.value = data.generated || null
      return true
    } catch {
      return false
    }
  }

  async function load() {
    if (await loadFile()) {
      loading.value = false
      return
    }

    const cached = readCache()
    if (cached) {
      stats.value = cached
      loading.value = false
      return
    }

    try {
      const { data: subfamilies } = await makeAPIRequest.get('/taxon_names.json', {
        params: {
          taxon_name_id: [FAMILY_TAXON_NAME_ID],
          descendants: true,
          validity: true,
          rank: [RANK.subfamily],
          per: 200
        }
      })

      const list = subfamilies.filter((s) => s.parent_id === FAMILY_TAXON_NAME_ID)

      const base = {}
      list.forEach((s) => {
        base[s.name] = {
          taxonNameId: s.id,
          author: s.cached_author_year || '',
          otuId: null,
          genera: null,
          species: null,
          speciesNameOnly: null,
          names: null,
          specimens: null,
          images: null
        }
      })
      stats.value = base

      // OTU ids so we can link to the taxon pages
      const { data: otus } = await makeAPIRequest.get('/otus.json', {
        params: { taxon_name_id: list.map((s) => s.id), per: 500 }
      })
      const byTaxon = Object.fromEntries(list.map((s) => [s.id, s.name]))
      otus.forEach((o) => {
        const name = byTaxon[o.taxon_name_id]
        if (name && !stats.value[name].otuId) stats.value[name].otuId = o.id
      })

      const jobs = []
      list.forEach((s) => {
        const scope = { taxon_name_id: [s.id], descendants: true }
        const set = (key) => (value) => {
          stats.value[s.name][key] = value
        }
        jobs.push(() => count('/taxon_names.json', { ...scope, validity: true, rank: [RANK.genus] }).then(set('genera')))
        // Curated species have an OTU (a taxon page); names imported from checklists
        // (e.g. Taxapad via ChecklistBank) have none until someone curates them
        jobs.push(() => count('/taxon_names.json', { ...scope, validity: true, otus: true, rank: [RANK.species] }).then(set('species')))
        jobs.push(() => count('/taxon_names.json', { ...scope, validity: true, otus: false, rank: [RANK.species] }).then(set('speciesNameOnly')))
        jobs.push(() => count('/taxon_names.json', scope).then(set('names')))
        jobs.push(() => count('/collection_objects.json', scope).then(set('specimens')))
        jobs.push(() => count('/images.json', scope).then(set('images')))
      })

      await pool(jobs)
      generated.value = new Date().toISOString()
      writeCache(stats.value)
    } catch {
      error.value = true
    } finally {
      loading.value = false
    }
  }

  load()

  return { stats, loading, error, generated }
}
