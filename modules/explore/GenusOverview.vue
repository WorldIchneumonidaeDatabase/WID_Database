<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Genus overview"
      :title="name"
      :subtitle="subtitle"
    >
      <div class="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div
          v-for="s in headStats"
          :key="s.label"
        >
          <div class="text-2xl sm:text-3xl font-bold tabular-nums leading-none">
            <span
              v-if="s.value === null"
              class="inline-block h-7 w-14 rounded bg-white/15 align-middle"
            />
            <template v-else>{{ s.value }}</template>
          </div>
          <div class="mt-1 text-xs uppercase tracking-wider text-white/60">{{ s.label }}</div>
        </div>
        <div class="flex flex-wrap gap-2 sm:ml-auto">
          <RouterLink
            v-if="otu"
            :to="{ name: 'otus-id-overview', params: { id: otu.id } }"
            class="inline-flex items-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#13223f] hover:bg-white/90"
          >
            Taxon page: names, catalogue, records →
          </RouterLink>
          <RouterLink
            v-if="taxon"
            :to="{ path: '/classification', query: { focus: taxon.id } }"
            class="inline-flex items-center rounded-lg px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
          >
            Show in the classification
          </RouterLink>
          <RouterLink
            v-if="subfamily"
            :to="`/subfamilies/${subfamily.name}`"
            class="inline-flex items-center rounded-lg px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
          >
            {{ subfamily.name }} overview
          </RouterLink>
        </div>
      </div>
    </PageHeader>

    <section class="container mx-auto px-4 py-8 sm:py-10">
      <p
        v-if="notFound"
        class="rounded-xl bg-amber-50 p-5 text-amber-900 ring-1 ring-amber-200"
      >
        “{{ name }}” is not a valid genus of Ichneumonidae in WID.
        <RouterLink
          to="/classification"
          class="font-semibold underline"
          >Browse the classification</RouterLink
        >.
      </p>

      <template v-else-if="taxon">
        <!-- photos -->
        <div
          v-if="photos.length"
          class="go-strip mb-8"
        >
          <figure
            v-for="ph in photos"
            :key="ph.id"
            class="go-photo"
          >
            <img
              :src="ph.medium"
              :alt="ph.caption || `${name}: photograph`"
              loading="lazy"
            />
            <figcaption :title="ph.caption">
              {{ ph.caption }}<span
                v-if="ph.license"
                class="opacity-70"
                >{{ ph.caption ? ' · ' : '' }}{{ ph.license }}</span
              >
            </figcaption>
          </figure>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div class="min-w-0 lg:col-span-6 xl:col-span-5 flex flex-col gap-6">
            <!-- type species -->
            <VCard>
              <VCardHeader><h2 class="text-md">Type species</h2></VCardHeader>
              <VCardContent class="text-sm [&_i]:italic">
                <template v-if="typeInfo">
                  <p class="text-base">
                    <RouterLink
                      v-if="typeInfo.nameOtuId || typeInfo.otuId"
                      :to="{ name: 'otus-id-overview', params: { id: typeInfo.nameOtuId || typeInfo.otuId } }"
                      class="font-semibold text-primary-color hover:underline"
                      ><span v-html="typeInfo.original"
                    /></RouterLink>
                    <span
                      v-else
                      class="font-semibold"
                      v-html="typeInfo.original"
                    />
                  </p>
                  <p
                    v-if="typeInfo.method || typeInfo.citation"
                    class="mt-1 text-base-content/70"
                  >
                    {{ typeInfo.method }}<template v-if="typeInfo.citation"> ({{ typeInfo.citation }})</template>
                  </p>
                  <p
                    v-if="typeInfo.current"
                    class="mt-1 text-base-content/70"
                  >
                    now <span v-html="typeInfo.current" />
                  </p>
                </template>
                <p
                  v-else
                  class="text-base-content/60"
                >
                  {{ typeLoading ? 'Loading…' : 'Type species not yet entered in WID.' }}
                </p>
              </VCardContent>
            </VCard>

            <!-- species -->
            <VCard>
              <VCardHeader class="flex flex-wrap items-baseline justify-between gap-3">
                <h2 class="text-md">Species</h2>
                <button
                  v-if="species.length"
                  type="button"
                  class="text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
                  @click="downloadSpecies"
                >
                  Download (CSV)
                </button>
              </VCardHeader>
              <VCardContent class="text-sm">
                <p
                  v-if="speciesLoading"
                  class="text-base-content/60"
                >
                  Loading the species…
                </p>
                <p
                  v-else-if="!species.length"
                  class="text-base-content/60"
                >
                  No valid species in WID yet.
                </p>
                <ul
                  v-else
                  class="go-species"
                >
                  <li
                    v-for="s in shownSpecies"
                    :key="s.id"
                    class="[&_i]:italic"
                  >
                    <RouterLink
                      v-if="s.otuId"
                      :to="{ name: 'otus-id-overview', params: { id: s.otuId } }"
                      class="hover:underline"
                      ><span v-html="s.html"
                    /></RouterLink>
                    <span
                      v-else
                      v-html="s.html"
                    />
                    <span class="text-base-content/55">{{ ' ' + s.author }}</span>
                    <span
                      v-if="!s.checked"
                      class="go-notyet"
                      >not yet checked</span
                    >
                  </li>
                </ul>
                <button
                  v-if="species.length > shownSpecies.length"
                  type="button"
                  class="mt-2 text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
                  @click="showAll = true"
                >
                  Show all {{ nf(species.length) }}
                </button>
              </VCardContent>
            </VCard>

            <!-- history -->
            <VCard v-if="decades.length">
              <VCardHeader><h2 class="text-md">Species described over time</h2></VCardHeader>
              <VCardContent class="text-sm">
                <div class="go-chart">
                  <div
                    v-for="d in decades"
                    :key="d.decade"
                    class="go-col"
                    :title="`${d.decade}s: ${d.count} species`"
                  >
                    <span
                      class="go-bar"
                      :style="{ height: d.pct + '%' }"
                    />
                  </div>
                </div>
                <div class="mt-1 flex justify-between text-xs text-base-content/55">
                  <span>{{ decades[0].decade }}</span><span>{{ decades.at(-1).decade }}</span>
                </div>
                <p
                  v-if="keyWorks.length"
                  class="mt-3 text-base-content/75"
                >
                  Most species described in
                  <template
                    v-for="(w, i) in keyWorks"
                    :key="w.key"
                    ><strong>{{ w.author }}, {{ w.year }}</strong> ({{ w.count }}){{ i < keyWorks.length - 1 ? '; ' : '.' }}</template
                  >
                </p>
              </VCardContent>
            </VCard>
          </div>

          <div class="min-w-0 lg:col-span-6 xl:col-span-7 flex flex-col gap-6">
            <SubfamilyDistribution
              :taxon-name-id="taxon.id"
              :name="name"
              rank-label="genus"
            />
            <PanelAssociationsSummary
              v-if="otu"
              :otu-id="otu.id"
              :taxon="taxon"
            />
          </div>
        </div>
      </template>

      <p
        v-else
        class="text-base-content/60"
      >
        Loading {{ name }} from WID…
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { makeAPIRequest } from '@/utils/request'
import { loadTypeSpecies } from '@/modules/otus/helpers/typeSpecies'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import SubfamilyDistribution from '~/modules/subfamilyOverview/SubfamilyDistribution.vue'
import PanelAssociationsSummary from '~/panels/PanelAssociationsSummary/PanelAssociationsSummary.vue'
import { FAMILY_ID, RANK, ancestors, authorYear, downloadCsv, nf, otusOf, today, validSpecies } from './wid.js'

const route = useRoute()
const name = computed(() => {
  const n = String(route.params.name || '').trim()
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()
})
useHead({ title: computed(() => `${name.value} – genus overview - World Ichneumonidae Database (WID)`) })

const taxon = ref(null)
const otu = ref(null)
const chain = ref([])
const notFound = ref(false)
const species = ref([])
const speciesLoading = ref(true)
const photos = ref([])
const typeInfo = ref(null)
const typeLoading = ref(true)
const showAll = ref(false)

const subfamily = computed(() => chain.value.find((c) => c.rank === 'subfamily'))
const tribe = computed(() => chain.value.find((c) => c.rank === 'tribe'))
const subtitle = computed(() => {
  if (!taxon.value) return ''
  const where = [tribe.value?.name, subfamily.value?.name].filter(Boolean).join(', ')
  return `${name.value} ${taxon.value.cached_author_year || ''}${where ? ` — ${where}` : ''}`
})
const checked = computed(() => species.value.filter((s) => s.checked).length)
const headStats = computed(() => [
  { label: 'Valid species', value: speciesLoading.value ? null : nf(species.value.length) },
  { label: 'Checked, with a page', value: speciesLoading.value ? null : nf(checked.value) },
  { label: 'Not yet checked', value: speciesLoading.value ? null : nf(species.value.length - checked.value) }
])
const shownSpecies = computed(() => (showAll.value ? species.value : species.value.slice(0, 60)))

// history and key works, from the species themselves
const decades = computed(() => {
  const by = {}
  for (const s of species.value) if (s.year) by[Math.floor(s.year / 10) * 10] = (by[Math.floor(s.year / 10) * 10] || 0) + 1
  const keys = Object.keys(by).map(Number).sort((a, b) => a - b)
  if (keys.length < 2) return []
  const max = Math.max(...Object.values(by))
  const out = []
  for (let d = keys[0]; d <= keys.at(-1); d += 10) out.push({ decade: d, count: by[d] || 0, pct: by[d] ? Math.max(4, Math.round((by[d] / max) * 100)) : 0 })
  return out
})
const keyWorks = computed(() => {
  const by = {}
  for (const s of species.value) if (s.year && s.authorName) by[`${s.authorName}|${s.year}`] = (by[`${s.authorName}|${s.year}`] || 0) + 1
  return Object.entries(by)
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k, count]) => ({ key: k, author: k.split('|')[0], year: k.split('|')[1], count }))
})

async function load(n) {
  taxon.value = otu.value = typeInfo.value = null
  chain.value = []
  species.value = []
  photos.value = []
  notFound.value = false
  speciesLoading.value = typeLoading.value = true
  showAll.value = false
  try {
    const { data } = await makeAPIRequest.get('/taxon_names.json', {
      params: { name: n, rank: [RANK.genus], validity: true, taxon_name_id: [FAMILY_ID], descendants: true, per: 100 }
    })
    // the name filter also returns similar names: keep the exact one
    const t0 = (data || []).find((t) => (t.cached || t.name) === n)
    if (!t0) {
      notFound.value = true
      return
    }
    const [{ data: full }, { data: otus }, up] = await Promise.all([
      makeAPIRequest.get(`/taxon_names/${t0.id}`, { params: { extend: ['type_taxon_name_relationship'] } }),
      makeAPIRequest.get('/otus', { params: { taxon_name_id: [t0.id] } }),
      ancestors(t0)
    ])
    if (n !== name.value) return
    taxon.value = full
    otu.value = otus?.[0] || null
    chain.value = up || []

    // type species
    loadTypeSpecies(full.type_taxon_name_relationship)
      .then((info) => (typeInfo.value = info))
      .catch(() => {})
      .finally(() => (typeLoading.value = false))

    // species, checked first then alphabetical
    validSpecies(t0.id)
      .then(async ({ all, curatedIds }) => {
        const pages = await otusOf(all.filter((s) => curatedIds.has(s.id)).map((s) => s.id))
        if (n !== name.value) return
        species.value = all
          .map((s) => ({
            ...authorYearOf(s),
            id: s.id,
            html: s.cached_html || s.cached,
            name: s.cached,
            author: s.cached_author_year || '',
            checked: curatedIds.has(s.id),
            otuId: pages.get(s.id) || null
          }))
          .sort((a, b) => a.name.localeCompare(b.name))
      })
      .catch(() => {})
      .finally(() => (speciesLoading.value = false))

    // photographs
    makeAPIRequest
      .get('/images', { params: { taxon_name_id: [t0.id], descendants: true, per: 24, extend: ['depictions', 'attribution'] } })
      .then(({ data: imgs }) => {
        if (n !== name.value) return
        photos.value = (imgs || [])
          .filter((im) => im.medium)
          .slice(0, 8)
          .map((im) => ({
            id: im.id,
            medium: im.medium,
            caption: (im.depictions || []).map((d) => d.caption).find(Boolean) || '',
            license: im.attribution?.license?.name || ''
          }))
      })
      .catch(() => {})
  } catch {
    notFound.value = true
  }
}
watch(name, (n) => n && load(n), { immediate: true })

function authorYearOf(t) {
  const { author, year } = authorYear(t)
  return { authorName: author, year }
}

function downloadSpecies() {
  downloadCsv(
    `WID_${name.value}_species_${today()}.csv`,
    ['species', 'author', 'checked_in_WID', 'wid_page'],
    species.value.map((s) => [s.name, s.author, s.checked ? 'yes' : 'no', s.otuId ? `${location.origin}/otus/${s.otuId}/overview` : ''])
  )
}
</script>

<style scoped>
.go-strip {
  display: flex;
  gap: 0.75rem;
  overflow-x: auto;
}
.go-photo {
  flex: 0 0 auto;
  width: 15rem;
  border-radius: 0.75rem;
  overflow: hidden;
  background: rgb(var(--color-base-foreground));
  box-shadow: 0 0 0 1px rgba(var(--color-base-border), 0.4);
}
.go-photo img {
  display: block;
  width: 100%;
  height: 10rem;
  object-fit: cover;
}
.go-photo figcaption {
  padding: 0.4rem 0.6rem;
  font-size: 0.7rem;
  line-height: 1.3;
  color: rgba(var(--color-base-content), 0.7);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.go-species {
  columns: 2 14rem;
  column-gap: 1.5rem;
}
.go-species li {
  break-inside: avoid;
  padding: 0.1rem 0;
}
.go-notyet {
  margin-left: 0.35rem;
  font-size: 0.68rem;
  color: rgb(180 83 9);
}
:global(.dark) .go-notyet {
  color: rgb(252 211 77);
}
.go-chart {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 70px;
  border-bottom: 1px solid rgba(var(--color-base-border), 0.7);
}
.go-col {
  flex: 1 1 0;
  height: 100%;
  display: flex;
  align-items: flex-end;
}
.go-bar {
  display: block;
  width: 100%;
  border-radius: 2px 2px 0 0;
  background: rgb(var(--color-primary));
}
:global(.dark) .go-bar {
  background: #38bdf8;
}
</style>
