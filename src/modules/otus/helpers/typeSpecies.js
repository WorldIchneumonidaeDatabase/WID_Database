import { makeAPIRequest } from '@/utils/request'

// How a type was fixed, from the TaxonWorks relationship type (ICZN wording)
const METHODS = [
  [/OriginalDesignation$/, 'by original designation'],
  [/Monotypy::Original$/, 'by monotypy'],
  [/Monotypy::Subsequent$/, 'by subsequent monotypy'],
  [/Monotypy$/, 'by monotypy'],
  [/Tautonymy::Absolute$/, 'by absolute tautonymy'],
  [/Tautonymy::Linnaean$/, 'by Linnaean tautonymy'],
  [/Tautonymy$/, 'by tautonymy'],
  [/SubsequentDesignation$/, 'by subsequent designation'],
  [/RulingByCommission$/, 'by ruling of the Commission (ICZN)']
]

export function typeMethod(rel) {
  const type = String(rel?.type || '')
  const hit = METHODS.find(([re]) => re.test(type))
  if (hit) return hit[1]
  // fallback: "type species by original designation of" → "by original designation"
  return String(rel?.subject_status_tag || '')
    .replace(/^type (species|genus)\s*/i, '')
    .replace(/\s*of$/, '')
    .trim()
}

// "Type species" for a genus-group name, "Type genus" for a family-group name
export function typeLabel(rel) {
  return /Typification::Family/.test(String(rel?.type || '')) ? 'Type genus' : 'Type species'
}

const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
const cache = new Map()

async function otuOf(taxonNameId) {
  try {
    const { data } = await makeAPIRequest.get('/otus', { params: { 'taxon_name_id[]': taxonNameId } })
    return data?.[0]?.id || null
  } catch {
    return null
  }
}

// Everything the page shows about a type species / type genus:
// { label, method, original, current, otuId, citation }
export function loadTypeSpecies(rel) {
  if (!rel?.subject_taxon_name_id) return Promise.resolve(null)
  const key = rel.id || rel.subject_taxon_name_id
  if (cache.has(key)) return cache.get(key)

  const job = (async () => {
    const id = rel.subject_taxon_name_id
    const [tnRes, citRes] = await Promise.allSettled([
      makeAPIRequest.get(`/taxon_names/${id}`, { params: { extend: ['original_combination'] } }),
      rel.id
        ? makeAPIRequest.get('/citations', {
            params: { citation_object_type: 'TaxonNameRelationship', citation_object_id: rel.id }
          })
        : Promise.resolve({ data: [] })
    ])
    const tn = tnRes.status === 'fulfilled' ? tnRes.value.data : null
    const cits = citRes.status === 'fulfilled' ? citRes.value.data || [] : []

    const author = tn?.cached_author_year || ''
    const currentHtml = tn ? `${tn.cached_html || tn.cached}${author ? ' ' + author : ''}` : rel.subject_name
    // The type is cited in its original combination (author without parentheses)
    const original = tn?.original_combination
      ? `${tn.original_combination.replace(/\s*\(([^()]*\d{4}[^()]*)\)\s*$/, ' $1')}`
      : currentHtml

    // Current valid name: the name itself, or the name it is now a synonym of
    let validId = id
    let current = currentHtml
    if (tn && tn.cached_valid_taxon_name_id && tn.cached_valid_taxon_name_id !== tn.id) {
      validId = tn.cached_valid_taxon_name_id
      try {
        const { data: v } = await makeAPIRequest.get(`/taxon_names/${validId}`)
        current = `${v.cached_html || v.cached}${v.cached_author_year ? ' ' + v.cached_author_year : ''}`
      } catch {
        current = ''
      }
    }
    const same = (a, b) => plain(a).replace(/[()]/g, '') === plain(b).replace(/[()]/g, '')

    const c = cits[0]
    const citation = c
      ? c.citation_source_body || [c.source?.cached_author_string, c.source?.year].filter(Boolean).join(', ') + (c.pages ? `: ${c.pages}` : '')
      : ''

    return {
      label: typeLabel(rel),
      method: typeMethod(rel),
      original,
      current: current && !same(current, original) ? current : '',
      // page of the type species as named (may be a synonym page) and of its valid name
      nameOtuId: await otuOf(id),
      validOtuId: validId !== id ? await otuOf(validId) : null,
      get otuId() {
        return this.validOtuId || this.nameOtuId
      },
      citation: citation.replace(/:(\S)/, ': $1')
    }
  })()

  cache.set(key, job)
  job.catch(() => cache.delete(key))
  return job
}
