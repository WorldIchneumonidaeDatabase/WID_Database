// Nomenclatural status of a name, from its TaxonWorks relationships and classifications,
// in words a reader understands: what kind of invalid or unavailable name it is, and
// which name it points to. Unavailable names (e.g. nomina nuda) are kept apart from
// available but invalid ones (synonyms, homonyms, misspellings).
import { makeAPIRequest } from '@/utils/request'

// Relationship types (after "TaxonNameRelationship::Iczn::"), most specific first.
// kind: short badge word; en/it: how the name relates to the other one.
const RELATIONSHIPS = [
  { match: /Synonym::Subjective/, kind: 'synonym', en: 'Junior subjective synonym of', it: 'Sinonimo soggettivo junior di' },
  { match: /Objective::UnjustifiedEmendation/, kind: 'emendation', en: 'Unjustified emendation of', it: 'Emendamento ingiustificato di' },
  { match: /Objective::UnnecessaryReplacementName/, kind: 'synonym', en: 'Unnecessary replacement name for', it: 'Nome sostitutivo non necessario per' },
  { match: /Objective::ReplacedHomonym/, kind: 'homonym', en: 'Junior homonym, replaced by', it: 'Omonimo junior, sostituito da' },
  { match: /Synonym::Objective/, kind: 'synonym', en: 'Junior objective synonym of', it: 'Sinonimo oggettivo junior di' },
  { match: /Synonym::Suppression/, kind: 'suppressed', en: 'Suppressed by the ICZN; see', it: 'Soppresso dalla ICZN; vedi' },
  { match: /Synonym/, kind: 'synonym', en: 'Junior synonym of', it: 'Sinonimo junior di' },
  { match: /Homonym::Primary/, kind: 'homonym', en: 'Junior primary homonym of', it: 'Omonimo primario junior di' },
  { match: /Homonym::Secondary/, kind: 'homonym', en: 'Junior secondary homonym of', it: 'Omonimo secondario junior di' },
  { match: /Homonym/, kind: 'homonym', en: 'Junior homonym of', it: 'Omonimo junior di' },
  { match: /Usage::IncorrectOriginalSpelling/, kind: 'misspelling', en: 'Incorrect original spelling of', it: 'Grafia originale errata di' },
  { match: /Usage::Misspelling/, kind: 'misspelling', en: 'Incorrect subsequent spelling of', it: 'Grafia successiva errata di' },
  { match: /Misapplication/, kind: 'misapplied', en: 'Name misapplied to', it: 'Nome applicato erroneamente a' },
  { match: /Invalidating/, kind: 'invalid', en: 'Invalid name; see', it: 'Nome non valido; vedi' }
]

// Classifications of the name itself (after "TaxonNameClassification::Iczn::")
const CLASSIFICATIONS = [
  { match: /Unavailable::NomenNudum/, kind: 'nomen nudum', unavailable: true, en: 'Nomen nudum: published without a description, so not available under the ICZN Code', it: 'Nomen nudum: pubblicato senza descrizione, quindi non disponibile secondo il Codice ICZN' },
  { match: /Unavailable::Excluded::Infrasubspecific/, kind: 'infrasubspecific', unavailable: true, en: 'Infrasubspecific name: not available under the ICZN Code', it: 'Nome infrasubspecifico: non disponibile secondo il Codice ICZN' },
  { match: /Unavailable::Suppressed/, kind: 'suppressed', unavailable: true, en: 'Suppressed by the ICZN: not available', it: 'Soppresso dalla ICZN: non disponibile' },
  { match: /Unavailable/, kind: 'unavailable', unavailable: true, en: 'Unavailable name under the ICZN Code', it: 'Nome non disponibile secondo il Codice ICZN' },
  { match: /NomenDubium/, kind: 'nomen dubium', en: 'Nomen dubium: a name of doubtful application', it: 'Nomen dubium: nome di applicazione dubbia' },
  { match: /NomenOblitum/, kind: 'nomen oblitum', en: 'Nomen oblitum: a forgotten name', it: 'Nomen oblitum: nome dimenticato' },
  { match: /Available::Invalid/, kind: 'invalid', en: 'Available but invalid name', it: 'Nome disponibile ma non valido' }
]

const firstMatch = (list, type) => list.find((r) => r.match.test(type))

export async function loadNameStatus(taxonNameId) {
  const [rels, cls] = await Promise.all([
    makeAPIRequest
      .get('/taxon_name_relationships', { params: { 'subject_taxon_name_id[]': taxonNameId, per: 100 } })
      .then(({ data }) => (Array.isArray(data) ? data : []))
      .catch(() => []),
    makeAPIRequest
      .get('/taxon_name_classifications', { params: { 'taxon_name_id[]': taxonNameId, per: 100 } })
      .then(({ data }) => (Array.isArray(data) ? data : []))
      .catch(() => [])
  ])

  const classification = cls
    .filter((c) => Number(c.taxon_name_id) === Number(taxonNameId) && /Iczn::/.test(c.type))
    .map((c) => firstMatch(CLASSIFICATIONS, c.type))
    .find(Boolean)

  const relations = rels
    .filter((r) => Number(r.subject_taxon_name_id) === Number(taxonNameId) && /Iczn::Invalidating|Iczn::.*Misapplication/.test(r.type))
    .map((r) => {
      const def = firstMatch(RELATIONSHIPS, r.type)
      return {
        def,
        objectId: r.object_taxon_name_id,
        objectName: r.object_name || '',
        tag: r.subject_status_tag || ''
      }
    })
    .filter((r) => r.def || r.tag)

  return { classification: classification || null, relations }
}
