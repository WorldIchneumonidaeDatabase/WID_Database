<template>
  <div>
    <div class="flex flex-wrap items-center gap-2">
      <span
        class="rounded-full bg-white/10 ring-1 ring-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-secondary-color"
      >
        {{ store.taxon.rank || 'Combination' }}
      </span>
      <span
        v-if="store.taxon.is_valid"
        class="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300"
        :title="store.taxon.short_status"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-current" />
        Valid
      </span>
      <span
        v-else
        class="inline-flex items-center gap-1 rounded-full bg-red-400/15 px-2.5 py-0.5 text-xs font-semibold text-red-300"
        :title="store.taxon.short_status"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-current" />
        {{ isUnavailable ? 'Unavailable' : 'Invalid' }}<template v-if="kindLabel"> · {{ kindLabel }}</template>
      </span>
      <!-- a valid name can still carry a status, e.g. nomen dubium -->
      <span
        v-if="store.taxon.is_valid && status.classification && !status.classification.unavailable"
        class="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200"
      >
        {{ status.classification.kind }}
      </span>
      <span
        v-for="status in store.taxon.descorator_status"
        :key="status"
        class="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/80"
      >
        {{ status }}
      </span>
    </div>

    <h1
      class="mt-3 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight [&_i]:font-bold"
      :title="store.taxon.short_status"
      v-html="store.taxon.full_name_tag"
    />

    <!-- Valid names below the family: open the classification at this taxon -->
    <RouterLink
      v-if="showInTree"
      :to="{ path: '/classification', query: { focus: store.taxon.id } }"
      class="mt-3 mr-2 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-white/85 ring-1 ring-white/20 hover:bg-white/10"
    >
      Show in the classification
    </RouterLink>

    <!-- Subfamilies of Ichneumonidae: link to their overview page -->
    <RouterLink
      v-if="subfamilyOverview"
      :to="subfamilyOverview"
      class="mt-3 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20"
    >
      {{ store.taxon.name }} overview: {{ /^\/genera\//.test(subfamilyOverview) ? 'species, map and hosts' : 'tree, history, map and hosts' }} →
    </RouterLink>

    <!-- Genus- and family-group pages: the type species / type genus, under the name -->
    <p
      v-if="typeInfo"
      class="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm text-white/75"
    >
      <span class="text-white/50">{{ typeInfo.label }}:</span>
      <RouterLink
        v-if="typeInfo.otuId"
        :to="{ name: 'otus-id-overview', params: { id: typeInfo.otuId } }"
        class="font-medium text-white/90 underline underline-offset-2 [&_i]:italic"
        ><span v-html="typeInfo.original"
      /></RouterLink>
      <span
        v-else
        class="font-medium text-white/90 [&_i]:italic"
        v-html="typeInfo.original"
      />
      <span
        v-if="typeInfo.method"
        class="text-white/50"
        >{{ typeInfo.method }}</span
      >
      <span
        v-if="typeInfo.current"
        class="text-white/50 [&_i]:italic"
        >· now <span v-html="typeInfo.current"
      /></span>
    </p>

    <!-- What kind of invalid or unavailable name this is, and the name it points to
         (e.g. "Junior primary homonym of …", "Nomen nudum: …") -->
    <div
      v-if="!store.taxon.is_valid && (status.classification || status.relations.length)"
      class="mt-3 inline-flex flex-col gap-1 rounded-lg bg-red-400/10 ring-1 ring-red-300/30 px-3 py-1.5 text-sm text-white/85"
      :class="isUnavailable && 'bg-white/10 ring-white/20'"
    >
      <p v-if="status.classification">{{ status.classification.en }}</p>
      <p
        v-for="r in status.relations"
        :key="r.objectId"
        class="flex flex-wrap items-baseline gap-x-2"
      >
        <span>{{ r.def ? r.def.en : r.tag }}</span>
        <RouterLink
          v-if="r.otuId"
          :to="{ name: 'otus-id-overview', params: { id: r.otuId } }"
          class="font-semibold text-white underline underline-offset-2 [&_i]:italic"
          ><span v-html="r.html"
        /></RouterLink>
        <span
          v-else
          class="font-semibold text-white [&_i]:italic"
          v-html="r.html"
        />
      </p>
    </div>

    <!-- A not-valid name: link to the valid one (when not already named above) -->
    <p
      v-if="validName && !status.relations.some((r) => Number(r.objectId) === Number(store.taxon.cached_valid_taxon_name_id))"
      class="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-red-400/10 ring-1 ring-red-300/30 px-3 py-1.5 text-sm text-white/85"
    >
      <span>{{ isUnavailable ? 'Unavailable name.' : 'Invalid name.' }}</span>
      <span>Valid name:</span>
      <RouterLink
        v-if="validName.otuId"
        :to="{ name: 'otus-id-overview', params: { id: validName.otuId } }"
        class="font-semibold text-white underline underline-offset-2 [&_i]:italic"
        ><span v-html="validName.html"
      /></RouterLink>
      <span
        v-else
        class="font-semibold text-white [&_i]:italic"
        v-html="validName.html"
      />
    </p>

    <!-- Came from the search with an earlier combination of this species -->
    <p
      v-if="cameFrom"
      class="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-white/10 ring-1 ring-white/15 px-3 py-1.5 text-sm text-white/85"
    >
      <span>You searched for</span>
      <em class="font-semibold text-white">{{ cameFrom }}</em>
      <span>— an earlier combination of this species.</span>
    </p>

    <p
      v-if="commonNames"
      class="mt-2 text-white/75"
    >
      <CommonNames />
    </p>

    <!-- At a glance -->
    <dl
      v-if="facts.length"
      class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm"
    >
      <div
        v-for="fact in facts"
        :key="fact.label"
        class="flex items-baseline gap-1.5"
        :title="fact.title || ''"
      >
        <dt class="text-white/50">{{ fact.label }}</dt>
        <dd
          class="text-white/90 font-medium [&_i]:italic"
          v-html="fact.value"
        />
      </div>
    </dl>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { makeAPIRequest } from '@/utils/request'
import { useRoute } from 'vue-router'
import { useOtuStore } from '../store/store'
import CommonNames from './CommonNames.vue'
import { loadNameStatus } from '../helpers/nameStatus.js'
import { loadTypeSpecies } from '../helpers/typeSpecies.js'
import { groupOf } from '~/panels/PanelSubfamilyProfile/phylogeny.js'

const store = useOtuStore()
const route = useRoute()

// Set by the global search: ?from=<name>&fromId=<its OTU>&fromStatus=invalid|combination
const cameFrom = computed(() => (route.query?.from ? String(route.query.from) : ''))

// For a not-valid name: the valid name and its page
const validName = ref(null)
watch(
  () => [store.taxon?.id, store.taxon?.cached_valid_taxon_name_id, store.taxon?.is_valid],
  async ([id, validId, isValid]) => {
    validName.value = null
    if (!id || !validId || isValid || validId === id) return
    try {
      const [{ data: t }, { data: otus }] = await Promise.all([
        makeAPIRequest.get(`/taxon_names/${validId}`),
        makeAPIRequest.get('/otus', { params: { 'taxon_name_id[]': validId } })
      ])
      if (store.taxon?.id !== id) return
      validName.value = {
        html: `${t.cached_html || t.cached}${t.cached_author_year ? ' ' + t.cached_author_year : ''}`,
        otuId: otus?.[0]?.id || null
      }
    } catch {
      validName.value = null
    }
  },
  { immediate: true }
)
// Status of this name (relationships and classifications in TaxonWorks), in ICZN terms
const status = ref({ classification: null, relations: [] })
const isUnavailable = computed(() => store.taxon?.cached_is_available === false || !!status.value.classification?.unavailable)
const KIND_LABEL = {
  synonym: 'junior synonym',
  homonym: 'junior homonym',
  misspelling: 'incorrect spelling',
  emendation: 'unjustified emendation',
  suppressed: 'suppressed',
  misapplied: 'misapplied name',
  'nomen nudum': 'nomen nudum',
  infrasubspecific: 'infrasubspecific name',
  'nomen dubium': 'nomen dubium',
  'nomen oblitum': 'nomen oblitum'
}
const kindLabel = computed(() => {
  const kind = status.value.classification?.kind || status.value.relations[0]?.def?.kind
  return KIND_LABEL[kind] || ''
})
watch(
  () => store.taxon?.id,
  async (id) => {
    status.value = { classification: null, relations: [] }
    if (!id) return
    const s = await loadNameStatus(id)
    const ids = [...new Set(s.relations.map((r) => r.objectId).filter(Boolean))]
    const otuOf = new Map()
    const htmlOf = new Map()
    await Promise.all(
      ids.map(async (oid) => {
        try {
          const [{ data: tn }, { data: otus }] = await Promise.all([
            makeAPIRequest.get(`/taxon_names/${oid}`),
            makeAPIRequest.get('/otus', { params: { 'taxon_name_id[]': oid } })
          ])
          htmlOf.set(oid, `${tn.cached_html || tn.cached}${tn.cached_author_year ? ' ' + tn.cached_author_year : ''}`)
          otuOf.set(oid, otus?.[0]?.id || null)
        } catch {
          /* name only */
        }
      })
    )
    if (store.taxon?.id !== id) return
    status.value = {
      classification: s.classification,
      relations: s.relations.map((r) => ({ ...r, html: htmlOf.get(r.objectId) || r.objectName, otuId: otuOf.get(r.objectId) || null }))
    }
  },
  { immediate: true }
)

// Type species (genus group) or type genus (family group), shown under the name
const typeInfo = ref(null)
watch(
  () => store.taxon?.type_taxon_name_relationship,
  async (rel) => {
    typeInfo.value = null
    const id = store.taxon?.id
    if (!rel?.subject_taxon_name_id || !store.taxon?.is_valid) return
    try {
      const data = await loadTypeSpecies(rel)
      if (store.taxon?.id === id) typeInfo.value = data
    } catch {
      typeInfo.value = null
    }
  },
  { immediate: true }
)

// Valid names from subfamily down to species can be shown in the classification tree
const showInTree = computed(() => {
  const t = store.taxon || {}
  return t.is_valid && /Iczn::(FamilyGroup::(Subfamily|Tribe|Subtribe)|GenusGroup::(Genus|Subgenus)|SpeciesGroup::Species)$/.test(t.rank_string || '') && t.id !== 762910
})

// Valid subfamilies and genera of Ichneumonidae have an overview page
const subfamilyOverview = computed(() => {
  const t = store.taxon || {}
  if (!t.is_valid) return ''
  if (/Subfamily$/.test(t.rank_string || '') && groupOf(t.name)) return `/subfamilies/${t.name}`
  if (/GenusGroup::Genus$/.test(t.rank_string || '') && inFamily.value) return `/genera/${t.name}`
  return ''
})
// is this genus inside Ichneumonidae? (one small query: the family's descendants with this id)
const inFamily = ref(false)
watch(
  () => (/GenusGroup::Genus$/.test(store.taxon?.rank_string || '') && store.taxon?.is_valid ? store.taxon.id : null),
  async (id) => {
    inFamily.value = false
    if (!id) return
    try {
      const { data } = await makeAPIRequest.get('/taxon_names.json', {
        params: { taxon_name_id: [762910], descendants: true, name: store.taxon.name, per: 5 }
      })
      if (store.taxon?.id === id) inFamily.value = (data || []).some((t) => t.id === id)
    } catch {}
  },
  { immediate: true }
)

const commonNames = computed(() => store.taxonomy.commonNames?.length)

const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
const fmt = (n) => Number(n).toLocaleString('en-US')

const facts = computed(() => {
  const t = store.taxon || {}
  const c = store.catalog || {}
  const out = []

  // Original combination, only when it differs from the current name
  if (t.original_combination && plain(t.original_combination) !== plain(t.full_name_tag)) {
    out.push({ label: 'Original combination', value: t.original_combination })
  }

  // For genera and above: how many valid species sit below this taxon
  const speciesRow = (Array.isArray(c.stats) ? c.stats : []).find((s) => s.rank === 'species')
  const isSpeciesGroup = /SpeciesGroup/.test(t.rank_string || '')
  if (!isSpeciesGroup && speciesRow?.names?.valid) {
    out.push({ label: 'Valid species', value: fmt(speciesRow.names.valid) })
  }

  const synonyms = store.taxonomy?.synonyms?.length || 0
  if (synonyms) out.push({ label: 'Synonyms & combinations', value: fmt(synonyms) })

  if (c.timeline?.length) out.push({ label: 'Nomenclatural acts', value: fmt(c.timeline.length) })
  if (c.sources?.length) out.push({ label: 'References', value: fmt(c.sources.length) })

  // Type depositories, e.g. [[["ANSP", "Academy of Natural Sciences of Philadelphia"]]]
  const repos = (Array.isArray(c.repositories) ? c.repositories : []).flat().filter((r) => Array.isArray(r) && r[0])
  if (repos.length) {
    const unique = [...new Map(repos.map((r) => [r[0], r[1]])).entries()]
    out.push({
      label: unique.length > 1 ? 'Type depositories' : 'Type depository',
      value: unique.map(([code]) => code).join(', '),
      title: unique.map(([code, name]) => `${code}: ${name}`).join('\n')
    })
  }

  // When this name was last changed in WID (the name or its OTU, whichever is newer)
  const stamps = [t.updated_at, store.otu?.updated_at].filter(Boolean).map((d) => Date.parse(d)).filter(Number.isFinite)
  if (stamps.length) {
    const last = new Date(Math.max(...stamps))
    out.push({
      label: 'Updated',
      value: last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      title: 'Last change to this name in WID (TaxonWorks)'
    })
  }

  return out
})
</script>
