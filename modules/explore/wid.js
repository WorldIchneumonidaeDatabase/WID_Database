// Small helpers shared by the Explore pages (genus overviews, authors, type depositories,
// hosts, gallery): all data are read live from TaxonWorks with the public token.
import { makeAPIRequest } from '@/utils/request'

export const FAMILY_ID = 762910
export const RANK = {
  subfamily: 'NomenclaturalRank::Iczn::FamilyGroup::Subfamily',
  tribe: 'NomenclaturalRank::Iczn::FamilyGroup::Tribe',
  genus: 'NomenclaturalRank::Iczn::GenusGroup::Genus',
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
}

export const nf = (n) => Number(n || 0).toLocaleString('en-US')
export const plain = (s) =>
  String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

// every page of a list endpoint (first page, then the rest four at a time)
export async function getAll(url, params = {}, per = 2000) {
  const first = await makeAPIRequest.get(url, { params: { ...params, per, page: 1 } })
  const out = [...(first.data || [])]
  const total = Number(first.headers['pagination-total']) || out.length
  const pages = Math.ceil(total / per)
  for (let p = 2; p <= pages; p += 4) {
    const batch = []
    for (let q = p; q < p + 4 && q <= pages; q++) batch.push(makeAPIRequest.get(url, { params: { ...params, per, page: q } }))
    for (const r of await Promise.all(batch)) out.push(...(r.data || []))
  }
  return out
}

// pages (OTUs) of taxon names: id → otu id
export async function otusOf(ids) {
  const map = new Map()
  for (let i = 0; i < ids.length; i += 150) {
    const chunk = ids.slice(i, i + 150)
    const { data } = await makeAPIRequest.get('/otus', { params: { taxon_name_id: chunk, per: 400 } })
    for (const o of data || []) if (!map.has(o.taxon_name_id)) map.set(o.taxon_name_id, o.id)
  }
  return map
}

// "Gauld & Mitchell" → ["Gauld", "Mitchell"]
export const peopleOf = (author) =>
  String(author || '')
    .split(/\s*(?:&|,|\band\b)\s*/)
    .map((a) => a.trim())
    .filter((a) => a.length > 1)

// Valid species of a taxon (all of Ichneumonidae by default), and the ids of those with a page
export async function validSpecies(taxonNameId = FAMILY_ID) {
  const scope = { taxon_name_id: [taxonNameId], descendants: true, validity: true, rank: [RANK.species] }
  const [all, curated] = await Promise.all([getAll('/taxon_names.json', scope), getAll('/taxon_names.json', { ...scope, otus: true })])
  return { all, curatedIds: new Set(curated.map((t) => t.id)) }
}

// The chain of valid names above a taxon, up to the family: [{ id, name, rank }, …]
export async function ancestors(t) {
  const out = []
  let pid = t.parent_id
  for (let i = 0; i < 6 && pid && pid !== FAMILY_ID; i++) {
    const { data } = await makeAPIRequest.get(`/taxon_names/${pid}`)
    out.unshift({ id: data.id, name: data.cached || data.name, rank: data.rank })
    pid = data.parent_id
  }
  return pid === FAMILY_ID ? out : null // null: not in Ichneumonidae
}

// Save rows as a CSV file
export function downloadCsv(filename, header, rows) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [header.map(q).join(','), ...rows.map((r) => r.map(q).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export const today = () => new Date().toISOString().slice(0, 10)

// "(Gravenhorst, 1829)" → { author: 'Gravenhorst', year: 1829 }
export function authorYear(t) {
  const s = String(t?.cached_author_year || '').replace(/[()[\]]/g, '').trim()
  const m = s.match(/^(.*?),?\s*(\d{4})\s*$/)
  const year = Number(t?.year_of_publication) || (m ? Number(m[2]) : null)
  const author = (t?.verbatim_author || (m ? m[1] : s)).replace(/[()]/g, '').replace(/,\s*$/, '').trim()
  return { author, year }
}
