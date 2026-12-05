// Why a descendant name is not valid, for the Descendants panel.
// Since TaxonWorks #5201, /otus/:id/inventory/taxonomy also lists invalid names that are
// not synonyms (homonyms, nomina nuda, incorrect spellings...) among the descendants,
// marked with is_valid: false. This reads their status from TaxonWorks, in batches.
//   → Map<otuId, { kind: 'invalid' | 'unavailable', reason: string }>
import { makeAPIRequest } from '@/utils/request'

const cache = new Map()

// TaxonNameClassification types (last parts) → short reason
const CLASSIFICATIONS = [
  [/NomenNudum/, 'nomen nudum'],
  [/NomenDubium/, 'nomen dubium'],
  [/Suppressed/, 'suppressed'],
  [/Homonym/, 'homonym'],
  [/Excluded/, 'excluded'],
  [/IncorrectOriginalSpelling|Misspelling|UnjustifiedEmendation/, 'incorrect spelling']
]
// TaxonNameRelationship types → short reason (subject = the invalid name)
const RELATIONSHIPS = [
  [/Homonym/, 'junior homonym'],
  [/IncorrectOriginalSpelling|Misspelling|Misapplication|UnjustifiedEmendation|IncorrectSubsequentSpelling/, 'incorrect spelling'],
  [/Suppression/, 'suppressed'],
  [/Usage/, 'misapplied name']
]

const find = (list, type) => list.find(([re]) => re.test(type))?.[1] || null

export async function loadDescendantStatus(otuIds) {
  const ids = [...new Set(otuIds)].filter((id) => id && !cache.has(id))
  if (ids.length) {
    try {
      const q = new URLSearchParams({ per: '500' })
      ids.forEach((id) => q.append('otu_id[]', id))
      const { data: otus } = await makeAPIRequest.get(`/otus.json?${q}`)
      const tnByOtu = new Map((otus || []).map((o) => [o.id, o.taxon_name_id]))
      const tnIds = [...new Set([...tnByOtu.values()].filter(Boolean))]
      const cq = new URLSearchParams({ per: '500' })
      const rq = new URLSearchParams({ per: '500' })
      tnIds.forEach((id) => {
        cq.append('taxon_name_id[]', id)
        rq.append('subject_taxon_name_id[]', id)
      })
      const [{ data: cls }, { data: rels }] = tnIds.length
        ? await Promise.all([
            makeAPIRequest.get(`/taxon_name_classifications?${cq}`),
            makeAPIRequest.get(`/taxon_name_relationships?${rq}`)
          ])
        : [{ data: [] }, { data: [] }]
      ids.forEach((otuId) => {
        const tn = tnByOtu.get(otuId)
        const myCls = (cls || []).filter((c) => c.taxon_name_id === tn).map((c) => String(c.type))
        const myRels = (rels || []).filter((r) => r.subject_taxon_name_id === tn).map((r) => String(r.type))
        const unavailable = myCls.find((t) => /::Unavailable/.test(t))
        const reason =
          (unavailable && find(CLASSIFICATIONS, unavailable)) ||
          myRels.map((t) => find(RELATIONSHIPS, t)).find(Boolean) ||
          myCls.map((t) => find(CLASSIFICATIONS, t)).find(Boolean) ||
          ''
        cache.set(otuId, { kind: unavailable ? 'unavailable' : 'invalid', reason })
      })
    } catch {
      ids.forEach((id) => cache.set(id, { kind: 'invalid', reason: '' }))
    }
  }
  return new Map(otuIds.map((id) => [id, cache.get(id)]))
}
