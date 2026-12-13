// Everything in the "at a glance" box, read live from TaxonWorks when the page opens.
// (Distribution is shown by the real map on the overview page.)
// Each part fills in as soon as its own request returns; results are kept for the
// browser session so going back to the page is instant.
import { reactive, ref } from 'vue'
import { makeAPIRequest } from '@/utils/request'

const SPECIES = 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
const FOSSIL = 'TaxonNameClassification::Iczn::Fossil'
const plain = (s) =>
  String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
const norm = (s) =>
  plain(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z& ]/g, '')
    .trim()

async function getAll(url, params, per = 2000) {
  const out = []
  for (let page = 1; ; page++) {
    const { data, headers } = await makeAPIRequest.get(url, { params: { ...params, per, page } })
    out.push(...data)
    const total = Number(headers['pagination-total']) || 0
    if (!data.length || out.length >= total) break
  }
  return out
}

const cacheKey = (id) => `wid-sfp-v2-${id}`

export function useSubfamilyProfile() {
  const profile = ref(null)
  const loading = ref(false)

  async function load(taxonNameId) {
    try {
      const cached = sessionStorage.getItem(cacheKey(taxonNameId))
      if (cached) {
        profile.value = JSON.parse(cached)
        return
      }
    } catch {
      // no storage
    }

    const p = reactive({
      species: null,
      timeline: null,
      keyWorks: null,
      recentDescribed: null,
      recentAdded: null,
      fossils: null
    })
    profile.value = p
    loading.value = true
    const scope = { taxon_name_id: [taxonNameId], descendants: true }
    const otuOf = async (ids) => {
      if (!ids.length) return () => null
      const { data } = await makeAPIRequest.get('/otus', { params: { taxon_name_id: ids, per: 100 } })
      return (id) => data.find((o) => o.taxon_name_id === id)?.id || null
    }
    const card = (s, otu) => ({
      id: s.id,
      html: s.cached_html || s.cached,
      author: s.cached_author_year || '',
      year: s.year || null,
      added: s.created_at ? s.created_at.slice(0, 10) : null,
      otuId: otu(s.id)
    })

    const jobs = []

    // Species: timeline, authors, key works, most recently described
    jobs.push(
      (async () => {
        const species = await getAll('/taxon_names.json', { ...scope, validity: true, rank: [SPECIES] })
        p.species = species.length
        const decades = {}
        const authors = {}
        const works = {}
        for (const s of species) {
          if (s.year) {
            const d = Math.floor(s.year / 10) * 10
            decades[d] = (decades[d] || 0) + 1
          }
          String(s.cached_author || '')
            .split(/\s*(?:&|,|\band\b)\s*/)
            .map((a) => a.trim())
            .filter((a) => a.length > 1)
            .forEach((a) => (authors[a] = (authors[a] || 0) + 1))
          if (s.year && s.cached_author) {
            const k = `${s.cached_author}|${s.year}`
            works[k] = (works[k] || 0) + 1
          }
        }
        p.timeline = {
          decades: Object.entries(decades)
            .map(([d, n]) => ({ decade: Number(d), count: n }))
            .sort((a, b) => a.decade - b.decade),
          authors: Object.entries(authors)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([name, count]) => ({ name, count }))
        }

        const newest = species.filter((s) => s.year).sort((a, b) => b.year - a.year || b.id - a.id).slice(0, 5)
        const otu = await otuOf(newest.map((s) => s.id))
        p.recentDescribed = newest.map((s) => card(s, otu))

        const top = Object.entries(works)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .filter(([, n]) => n > 1)
        let sources = []
        if (top.length) {
          try {
            sources = await getAll('/sources.json', scope, 1000)
          } catch {
            sources = []
          }
        }
        p.keyWorks = top.map(([k, count]) => {
          const [author, year] = k.split('|')
          const m = sources.filter((src) => String(src.year) === year && norm(src.cached_author_string) === norm(author))
          return {
            author,
            year: Number(year),
            count,
            citation: m.length === 1 ? plain(m[0].cached) : '',
            doi: m.length === 1 ? m[0].doi || '' : ''
          }
        })
      })()
    )

    // Newest species pages (curated species, not imported names)
    jobs.push(
      (async () => {
        const { data } = await makeAPIRequest.get('/taxon_names.json', {
          params: { ...scope, validity: true, otus: true, rank: [SPECIES], per: 2000 }
        })
        const newest = data.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5)
        const otu = await otuOf(newest.map((s) => s.id))
        p.recentAdded = newest.map((s) => card(s, otu))
      })()
    )

    // Fossils
    jobs.push(
      (async () => {
        const rows = await getAll('/taxon_names.json', { ...scope, validity: true, rank: [SPECIES], taxon_name_classification: [FOSSIL] })
        const list = rows.sort((a, b) => (a.year || 0) - (b.year || 0)).slice(0, 8)
        const otu = await otuOf(list.map((s) => s.id))
        p.fossils = { count: rows.length, species: list.map((s) => card(s, otu)) }
      })()
    )

    await Promise.allSettled(jobs)
    loading.value = false
    try {
      sessionStorage.setItem(cacheKey(taxonNameId), JSON.stringify(p))
    } catch {
      // too big or no storage
    }
  }

  return { profile, loading, load }
}
