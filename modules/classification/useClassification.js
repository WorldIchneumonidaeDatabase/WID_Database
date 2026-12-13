// The classification of Ichneumonidae, read live from TaxonWorks, one subfamily at a time:
// a subfamily is loaded the first time it is opened (its tribes, genera, subgenera and
// valid species, and which species have a page), so the tree stays fast.
import { reactive } from 'vue'
import { makeAPIRequest } from '@/utils/request'

export const FAMILY_ID = 762910
const R = {
  subfamily: 'NomenclaturalRank::Iczn::FamilyGroup::Subfamily',
  tribe: 'NomenclaturalRank::Iczn::FamilyGroup::Tribe',
  subtribe: 'NomenclaturalRank::Iczn::FamilyGroup::Subtribe',
  genus: 'NomenclaturalRank::Iczn::GenusGroup::Genus',
  subgenus: 'NomenclaturalRank::Iczn::GenusGroup::Subgenus',
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
}
const RANK_ORDER = { tribe: 1, subtribe: 2, genus: 3, subgenus: 4, species: 5 }

async function getAll(params, per = 2000) {
  const out = []
  for (let page = 1; ; page++) {
    const { data, headers } = await makeAPIRequest.get('/taxon_names.json', { params: { ...params, per, page } })
    out.push(...data)
    if (!data.length || out.length >= (Number(headers['pagination-total']) || 0)) break
  }
  return out
}

const node = (t) => ({
  id: t.id,
  name: t.cached || t.name,
  html: t.cached_html || t.cached || t.name,
  author: t.cached_author_year || '',
  rank: t.rank || '',
  parentId: t.parent_id,
  children: [],
  species: 0,
  curated: 0,
  otuId: null,
  loaded: false,
  counted: false
})

// only what the tree needs, to keep the session cache small
const slim = (t) => ({
  id: t.id,
  cached: t.cached,
  cached_html: t.cached_html,
  cached_author_year: t.cached_author_year,
  rank: t.rank,
  parent_id: t.parent_id
})
const CACHE = 'wid-classification-v1-'
function readCache(id) {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE + id) || 'null')
    return c && Date.now() - c.t < 3600000 ? c.data : null
  } catch {
    return null
  }
}
function writeCache(id, data) {
  try {
    sessionStorage.setItem(CACHE + id, JSON.stringify({ t: Date.now(), data }))
  } catch {
    // too big for the session storage: fine, it is just slower next time
  }
}

// one shared store for every tree on the page
const state = reactive({ subfamilies: [], byId: {}, loading: {}, ready: false })

export function useClassification() {
  async function loadSubfamilies() {
    if (state.ready) return state.subfamilies
    const rows = await getAll({ taxon_name_id: [FAMILY_ID], descendants: true, validity: true, rank: [R.subfamily] }, 500)
    state.subfamilies = rows
      .filter((t) => t.parent_id === FAMILY_ID)
      .map(node)
      .sort((a, b) => a.name.localeCompare(b.name))
    state.subfamilies.forEach((n) => (state.byId[n.id] = n))
    state.ready = true
    return state.subfamilies
  }

  // Below one subfamily, in two steps so the genera show at once:
  //   1. tribes, genera and subgenera (one quick request) → the tree opens;
  //   2. the species and which of them have a page → counts and species, a moment later.
  // Both are kept for the browser session, so a subfamily opened again is instant.
  async function loadSubfamily(sf) {
    if (sf.loaded) return
    if (state.loading[sf.id]) return state.loading[sf.id]
    state.loading[sf.id] = (async () => {
      const scope = { taxon_name_id: [sf.id], descendants: true, validity: true }
      const cached = readCache(sf.id)
      const higher = cached?.higher || (await getAll({ ...scope, rank: [R.tribe, R.subtribe, R.genus, R.subgenus] }, 1000))
      attach(sf, higher)
      sf.loaded = true
      // step 2 in the background
      const counts = cached?.species
        ? Promise.resolve(cached)
        : Promise.all([getAll({ ...scope, rank: [R.species] }), getAll({ ...scope, rank: [R.species], otus: true })]).then(
            ([species, curated]) => ({
              species: species.map(slim),
              curatedIds: curated.map((t) => t.id)
            })
          )
      counts
        .then(({ species, curatedIds }) => {
          attach(sf, species, new Set(curatedIds))
          sf.counted = true
          writeCache(sf.id, { higher: higher.map(slim), species, curatedIds })
        })
        .catch(() => {})
    })()
    try {
      await state.loading[sf.id]
    } finally {
      delete state.loading[sf.id]
    }
  }

  // Put names under their parents (subfamily → tribe → genus → species) and recount
  function attach(sf, rows, curatedIds) {
    for (const t of rows) {
      if (state.byId[t.id]) continue
      const n = node(t)
      state.byId[n.id] = n
    }
    for (const t of rows) {
      const n = state.byId[t.id]
      const parent = n.parentId === sf.id ? sf : state.byId[n.parentId]
      if (parent && !parent.children.includes(n)) parent.children.push(n)
    }
    const count = (n) => {
      if (n.rank === 'species') {
        n.species = 1
        n.curated = curatedIds?.has(n.id) ? 1 : 0
        return
      }
      n.species = 0
      n.curated = 0
      for (const c of n.children) {
        count(c)
        n.species += c.species
        n.curated += c.curated
      }
      n.children.sort((a, b) => (RANK_ORDER[a.rank] || 9) - (RANK_ORDER[b.rank] || 9) || a.name.localeCompare(b.name))
    }
    count(sf)
  }

  // Pages (OTUs) of the given names, for the links
  async function loadPages(nodes) {
    const ids = nodes.filter((n) => n.otuId === null).map((n) => n.id)
    for (let i = 0; i < ids.length; i += 150) {
      const chunk = ids.slice(i, i + 150)
      const { data } = await makeAPIRequest.get('/otus', { params: { taxon_name_id: chunk, per: 400 } })
      for (const id of chunk) {
        const n = state.byId[id]
        if (n) n.otuId = data.find((o) => o.taxon_name_id === id)?.id || 0
      }
    }
  }

  // The chain of names from a taxon up to its subfamily (for "show in the classification")
  async function pathTo(id) {
    const path = []
    let cur = Number(id)
    for (let i = 0; i < 8 && cur && cur !== FAMILY_ID; i++) {
      const { data } = await makeAPIRequest.get(`/taxon_names/${cur}`)
      // a synonym points to its valid name
      if (data.cached_valid_taxon_name_id && data.cached_valid_taxon_name_id !== data.id && i === 0) {
        cur = data.cached_valid_taxon_name_id
        continue
      }
      path.unshift(data.id)
      cur = data.parent_id
    }
    return cur === FAMILY_ID ? path : []
  }

  // Every valid genus with its tribe and subfamily, for the download
  async function allGenera() {
    const scope = { taxon_name_id: [FAMILY_ID], descendants: true, validity: true }
    const [groups, genera] = await Promise.all([
      getAll({ ...scope, rank: [R.subfamily, R.tribe, R.subtribe] }, 1000),
      getAll({ ...scope, rank: [R.genus] })
    ])
    const by = new Map(groups.map((g) => [g.id, g]))
    const up = (pid, rank) => {
      let g = by.get(pid)
      while (g && g.rank !== rank) g = by.get(g.parent_id)
      return g?.cached || ''
    }
    return genera
      .map((g) => ({ subfamily: up(g.parent_id, 'subfamily'), tribe: up(g.parent_id, 'tribe'), genus: g.cached, author: g.cached_author_year || '' }))
      .sort((a, b) => a.subfamily.localeCompare(b.subfamily) || a.tribe.localeCompare(b.tribe) || a.genus.localeCompare(b.genus))
  }

  return { state, loadSubfamilies, loadSubfamily, loadPages, pathTo, allGenera }
}
