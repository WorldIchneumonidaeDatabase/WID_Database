<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Subfamily overview"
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
              class="inline-block h-7 w-16 rounded bg-white/15 align-middle"
            />
            <template v-else>{{ s.value }}</template>
          </div>
          <div class="mt-1 text-xs uppercase tracking-wider text-white/60">{{ s.label }}</div>
          <div
            v-if="s.note"
            class="text-xs text-white/50"
          >
            {{ s.note }}
          </div>
        </div>
        <div class="flex flex-wrap gap-2 sm:ml-auto">
          <RouterLink
            v-if="otu"
            :to="{ name: 'otus-id-overview', params: { id: otu.id } }"
            class="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#13223f] hover:bg-white/90"
          >
            Taxon page: names, catalogue, records →
          </RouterLink>
          <RouterLink
            to="/subfamilies"
            class="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
          >
            Compare all subfamilies
          </RouterLink>
        </div>
      </div>
    </PageHeader>

    <section class="container mx-auto px-4 py-8 sm:py-10">
      <p
        v-if="notFound"
        class="rounded-xl bg-amber-50 p-5 text-amber-900 ring-1 ring-amber-200"
      >
        “{{ name }}” is not a subfamily of Ichneumonidae in WID.
        <RouterLink
          to="/subfamilies"
          class="font-semibold underline"
          >See all subfamilies</RouterLink
        >.
      </p>

      <template v-else>
        <!-- Photo strip -->
        <div
          v-if="photos.length"
          class="sfo-strip mb-8"
        >
          <figure
            v-for="ph in photos"
            :key="ph.id"
            class="sfo-photo"
          >
            <img
              :src="ph.medium"
              :alt="ph.caption || `${name}: photograph`"
              loading="lazy"
            />
            <figcaption
              v-if="ph.caption || ph.license"
              :title="ph.caption"
            >
              <span v-if="ph.caption">{{ ph.caption }}</span>
              <span
                v-if="ph.license"
                class="opacity-70"
              >
                {{ ph.caption ? ' · ' : '' }}{{ ph.license }}</span
              >
            </figcaption>
          </figure>
        </div>

        <div
          v-if="taxon && otu"
          class="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div class="min-w-0 lg:col-span-6 xl:col-span-5 flex flex-col gap-6">
            <PanelSubfamilyProfile
              :otu-id="otu.id"
              :taxon="taxon"
              title="At a glance"
            />
          </div>
          <div class="min-w-0 lg:col-span-6 xl:col-span-7 flex flex-col gap-6">
            <SubfamilyDistribution
              :taxon-name-id="taxon.id"
              :name="name"
            />
            <div>
              <button
                v-if="!showRecordsMap"
                type="button"
                class="text-sm font-semibold text-primary-color dark:text-secondary-color hover:underline"
                @click="showRecordsMap = true"
              >
                Show every record on a detailed map →
              </button>
              <PanelMapV2
                v-else
                :otu-id="otu.id"
                :otu="otu"
                :taxon="taxon"
              />
            </div>
            <PanelAssociationsSummary
              :otu-id="otu.id"
              :taxon="taxon"
            />

            <!-- How complete this subfamily is in WID (pages/components/subfamilies/data) -->
            <VCard v-if="curation">
              <VCardHeader>
                <h2 class="text-md">How complete is {{ name }} in WID?</h2>
              </VCardHeader>
              <VCardContent class="text-sm">
                <div class="flex items-center gap-3">
                  <div class="h-2.5 flex-1 overflow-hidden rounded-full bg-base-muted/60">
                    <div
                      class="h-full rounded-full bg-emerald-500"
                      :style="{ width: progress + '%' }"
                    />
                  </div>
                  <span class="text-lg font-bold tabular-nums">{{ progress }}%</span>
                </div>
                <p class="mt-1 text-xs text-base-content/60">
                  Share of the curation checklist done for this subfamily. Each area below lists what is done, under way and still to do.
                </p>

                <ul class="mt-4 divide-y divide-base-border/40">
                  <li
                    v-for="area in areas"
                    :key="area.key"
                    class="py-3 first:pt-0 last:pb-0"
                  >
                    <div class="flex items-center justify-between gap-3">
                      <span class="font-semibold">{{ area.label }}</span>
                      <span
                        class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        :class="area.pill"
                        >{{ area.status }}</span
                      >
                    </div>
                    <p
                      v-if="area.done.length"
                      class="mt-1 text-xs"
                    >
                      <span class="font-semibold text-emerald-700 dark:text-emerald-400">Done:</span>
                      {{ area.done.join(', ') }}
                    </p>
                    <p
                      v-if="area.doing.length"
                      class="mt-0.5 text-xs"
                    >
                      <span class="font-semibold text-amber-700 dark:text-amber-300">Under way:</span>
                      {{ area.doing.join(', ') }}
                    </p>
                    <p
                      v-if="area.todo.length"
                      class="mt-0.5 text-xs"
                    >
                      <span class="font-semibold text-base-content/60">Still to do:</span>
                      {{ area.todo.join(', ') }}
                    </p>
                  </li>
                </ul>
              </VCardContent>
            </VCard>
          </div>
        </div>

        <p
          v-else
          class="text-base-content/60"
        >
          Loading {{ name }} from WID…
        </p>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { makeAPIRequest } from '@/utils/request'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import PanelSubfamilyProfile from '~/panels/PanelSubfamilyProfile/PanelSubfamilyProfile.vue'
import PanelMapV2 from '~/panels/PanelMapV2/PanelMapV2.vue'
import SubfamilyDistribution from './SubfamilyDistribution.vue'
import PanelAssociationsSummary from '~/panels/PanelAssociationsSummary/PanelAssociationsSummary.vue'
import { groupOf } from '~/panels/PanelSubfamilyProfile/phylogeny.js'
import subfamilyData from '~/pages/components/subfamilies/data'
import WORLD from '~/pages/components/subfamilies/data/worldSpecies.js'
import { CURATION_GROUPS, groupProgress, itemProgress, taskState } from '~/pages/components/subfamilies/curation.js'

const FAMILY = 762910
const RANK = {
  subfamily: 'NomenclaturalRank::Iczn::FamilyGroup::Subfamily',
  genus: 'NomenclaturalRank::Iczn::GenusGroup::Genus',
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
}

const route = useRoute()
// "/subfamilies/ophioninae" works too
const name = computed(() => {
  const n = String(route.params.name || '')
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()
})

const taxon = ref(null)
const otu = ref(null)
const notFound = ref(false)
const counts = ref({ genera: null, species: null, notYet: null })
const photos = ref([])
const showRecordsMap = ref(false)

const fmt = (n) => Number(n || 0).toLocaleString('en-US')
const world = computed(() => WORLD[name.value] || null)
const curation = computed(() => subfamilyData.find((d) => d.id === name.value) || null)
const progress = computed(() => (curation.value ? itemProgress(curation.value) : 0))
const group = computed(() => groupOf(name.value))

const subtitle = computed(() => {
  const parts = []
  if (taxon.value?.cached_author_year) parts.push(`${name.value} ${taxon.value.cached_author_year}`)
  if (group.value && group.value !== name.value) parts.push(`one of the ${group.value}`)
  return parts.join(' — ')
})

const headStats = computed(() => {
  const w = world.value
  const c = counts.value
  const approx = w?.approx ? '~' : ''
  const total = w?.species && c.species !== null ? Math.max(w.species, c.species + (c.notYet || 0)) : null
  return [
    {
      label: 'Valid genera',
      value: c.genera === null ? null : fmt(c.genera),
      note: w?.genera && c.genera !== null && c.genera <= w.genera ? `of ${approx}${fmt(w.genera)} in the world` : ''
    },
    {
      label: 'Curated species',
      value: c.species === null ? null : fmt(c.species),
      note: [c.notYet ? `+${fmt(c.notYet)} not yet checked` : '', total ? `of ${approx}${fmt(total)} described` : ''].filter(Boolean).join(' · ')
    },
    { label: 'Curation checklist', value: curation.value ? `${progress.value}%` : '—', note: 'of the tasks done' }
  ]
})

useHead({ title: computed(() => `${name.value} – subfamily overview`) })

async function count(params) {
  const { headers } = await makeAPIRequest.get('/taxon_names.json', { params: { ...params, per: 1, page: 1 } })
  return Number(headers['pagination-total']) || 0
}

async function load(n) {
  taxon.value = null
  otu.value = null
  notFound.value = false
  photos.value = []
  counts.value = { genera: null, species: null, notYet: null }
  try {
    const { data } = await makeAPIRequest.get('/taxon_names.json', {
      params: { name: n, rank: [RANK.subfamily], validity: true, per: 10 }
    })
    const t = (data || []).find((x) => x.parent_id === FAMILY) || (data || [])[0]
    if (!t) {
      notFound.value = true
      return
    }
    const [{ data: full }, { data: otus }] = await Promise.all([
      makeAPIRequest.get(`/taxon_names/${t.id}`),
      makeAPIRequest.get('/otus', { params: { taxon_name_id: [t.id] } })
    ])
    if (n !== name.value) return
    taxon.value = full
    otu.value = otus?.[0] || null

    const scope = { taxon_name_id: [t.id], descendants: true, validity: true }
    Promise.all([
      count({ ...scope, rank: [RANK.genus] }),
      count({ ...scope, otus: true, rank: [RANK.species] }),
      count({ ...scope, otus: false, rank: [RANK.species] })
    ])
      .then(([genera, species, notYet]) => {
        if (n === name.value) counts.value = { genera, species, notYet }
      })
      .catch(() => {})

    makeAPIRequest
      .get('/images', {
        params: { taxon_name_id: [t.id], descendants: true, per: 40, extend: ['depictions', 'attribution'] }
      })
      .then(({ data: imgs }) => {
        if (n !== name.value) return
        // whole-insect views first (habitus, lateral, dorsal), landscape pictures preferred
        const score = (im) => {
          const cap = (im.depictions || []).map((d) => d.caption || '').join(' ')
          return (/habitus|lateral|dorsal|female|male|holotype/i.test(cap) ? 2 : 0) + (im.width >= im.height ? 1 : 0)
        }
        photos.value = (imgs || [])
          .filter((im) => im.medium)
          .sort((a, b) => score(b) - score(a))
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

// The checklist in plain words, area by area
const LOWER = (t) => t.charAt(0).toLowerCase() + t.slice(1)
const areas = computed(() =>
  CURATION_GROUPS.map((g) => {
    const done = []
    const doing = []
    const todo = []
    for (const [key, label] of Object.entries(g.items)) {
      const st = taskState(curation.value?.[g.key]?.[key])
      ;(st === 'done' ? done : st === 'progress' ? doing : todo).push(LOWER(label))
    }
    const p = groupProgress(curation.value, g)
    const status = p >= 100 ? 'Complete' : done.length || doing.length ? 'In progress' : 'Not started'
    return {
      key: g.key,
      label: g.label,
      done,
      doing,
      todo,
      status,
      pill:
        status === 'Complete'
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300'
          : status === 'In progress'
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'
            : 'bg-base-muted text-base-content/70'
    }
  })
)

const dotClass = (s) =>
  s === 'done' ? 'bg-emerald-500 text-white' : s === 'progress' ? 'bg-amber-400 text-amber-950' : 'bg-base-muted text-base-content/50'
const dotGlyph = (s) => (s === 'done' ? '✓' : s === 'progress' ? '…' : '–')
</script>

<style scoped>
.sfo-strip {
  display: flex;
  gap: 0.75rem;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding-bottom: 0.25rem;
}
.sfo-photo {
  flex: 0 0 auto;
  width: 15rem;
  scroll-snap-align: start;
  border-radius: 0.75rem;
  overflow: hidden;
  background: rgb(var(--color-base-foreground));
  box-shadow: 0 0 0 1px rgba(var(--color-base-border), 0.4);
}
.sfo-photo img {
  display: block;
  width: 100%;
  height: 10rem;
  object-fit: cover;
}
.sfo-photo figcaption {
  padding: 0.4rem 0.6rem;
  font-size: 0.7rem;
  line-height: 1.3;
  color: rgba(var(--color-base-content), 0.7);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
