<template>
  <section
    aria-label="Database statistics"
    class="relative z-10 -mt-16 lg:-mt-20"
  >
    <div class="container mx-auto px-4">
      <div
        class="rounded-2xl bg-base-foreground shadow-xl shadow-black/5 ring-1 ring-base-border/40 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-base-border/40 overflow-hidden"
      >
        <div
          v-for="item in stats"
          :key="item.key"
          class="wid-stat p-5 sm:p-6 flex flex-col gap-3"
        >
          <span
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-color/10 text-primary-color dark:bg-secondary-color/10 dark:text-secondary-color"
          >
            <HomeIcon
              :name="item.icon"
              class="h-5 w-5"
            />
          </span>
          <div>
            <div
              class="text-2xl xl:text-3xl font-bold tracking-tight tabular-nums text-base-content"
            >
              <span
                v-if="item.count === null"
                class="wid-skeleton inline-block h-8 w-24 rounded align-middle"
              />
              <ClientOnly v-else>
                <AnimateNumber :number="item.count" />
              </ClientOnly>
            </div>
            <div class="mt-1 text-sm text-base-content/60">
              {{ item.label }}
            </div>
            <div
              v-if="item.note"
              class="mt-0.5 text-xs text-base-content/50"
            >
              {{ item.note }}
            </div>
            <!-- Curated vs. not yet curated, as a two-part bar -->
            <div
              v-if="item.split"
              class="mt-2"
              :title="item.split.title"
            >
              <div class="flex h-2 w-full overflow-hidden rounded-full bg-amber-500 dark:bg-amber-400">
                <span
                  class="block h-full rounded-l-full border-r-2 border-base-foreground bg-primary-color dark:bg-secondary-color"
                  :style="{ width: item.split.pct + '%' }"
                />
              </div>
              <div class="mt-1 flex flex-wrap gap-x-2 text-[11px] leading-4 text-base-content/55">
                <span><b class="font-semibold text-base-content/75">{{ fmt(item.split.curated) }}</b> curated</span>
                <span><b class="font-semibold text-amber-700 dark:text-amber-300">{{ fmt(item.split.rest) }}</b> not yet</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { makeAPIRequest } from '@/utils/request'
import AnimateNumber from '../AnimateNumber.vue'
import HomeIcon from './HomeIcon.vue'

// Counts come live from TaxonWorks; null shows a loading placeholder.
// Names are counted for Ichneumonidae only (the project also holds host names).
const FAMILY_ID = 762910
const SPECIES = ['NomenclaturalRank::Iczn::SpeciesGroup::Species']
const counts = ref({
  validSpecies: null,
  curatedSpecies: null,
  extantSpecies: null,
  taxonNames: null,
  projectSources: null,
  citations: null,
  images: null,
  collectionObjects: null
})

// Keys returned by the /stats endpoint
const STATS_KEYS = {
  projectSources: 'Project sources',
  citations: 'Citations',
  images: 'Images',
  collectionObjects: 'Collection objects'
}

const fmt = (n) => Number(n || 0).toLocaleString('en-US')

const stats = computed(() => {
  const { validSpecies: all, curatedSpecies: curated, extantSpecies: extant } = counts.value
  return [
    {
      key: 'validSpecies',
      icon: 'wasp',
      label: 'Valid species',
      count: all,
      note: extant === null ? '' : `${fmt(extant)} extant`,
      split:
        all && curated !== null
          ? {
              curated,
              rest: all - curated,
              pct: Math.round((curated / all) * 100),
              title: `${fmt(curated)} species curated by WID (with a taxon page); ${fmt(all - curated)} names imported but not yet checked`
            }
          : null
    },
    { key: 'taxonNames', icon: 'label', label: 'Scientific names', count: counts.value.taxonNames, note: 'incl. synonyms and combinations' },
    { key: 'projectSources', icon: 'books', label: 'References', count: counts.value.projectSources },
    { key: 'citations', icon: 'quotes', label: 'Citations', count: counts.value.citations },
    { key: 'images', icon: 'camera', label: 'Images', count: counts.value.images },
    { key: 'collectionObjects', icon: 'pinned', label: 'Specimen records', count: counts.value.collectionObjects }
  ]
})

makeAPIRequest('/stats')
  .then(({ data: { data } }) => {
    for (const [key, apiKey] of Object.entries(STATS_KEYS)) {
      if (Number.isFinite(data?.[apiKey])) counts.value[key] = data[apiKey]
    }
  })
  .catch(() => {})

// Number of taxon names matching the filter, within Ichneumonidae
async function countNames(extra = {}) {
  const { headers } = await makeAPIRequest('/taxon_names.json', {
    params: { page: 1, per: 1, taxon_name_id: [FAMILY_ID], descendants: true, ...extra }
  })
  const n = Number(headers['pagination-total'])
  return Number.isFinite(n) ? n : null
}

async function loadCounts() {
  try {
    const [all, curated, fossil, names] = await Promise.all([
      countNames({ validity: true, rank: SPECIES }),
      countNames({ validity: true, otus: true, rank: SPECIES }),
      countNames({ validity: true, rank: SPECIES, taxon_name_classification: ['TaxonNameClassification::Iczn::Fossil'] }),
      countNames()
    ])
    counts.value.validSpecies = all
    counts.value.curatedSpecies = curated
    if (all !== null && fossil !== null) counts.value.extantSpecies = all - fossil
    counts.value.taxonNames = names
  } catch {
    // leave placeholders
  }
}

loadCounts()
</script>

<style scoped>
/* Hairline dividers between tiles that adapt to the column count */
.wid-stat {
  box-shadow:
    inset -1px 0 0 rgba(var(--color-base-border), 0.35),
    inset 0 -1px 0 rgba(var(--color-base-border), 0.35);
}

.wid-skeleton {
  background: linear-gradient(90deg, rgba(var(--color-base-muted), 0.6), rgba(var(--color-base-muted), 1), rgba(var(--color-base-muted), 0.6));
  background-size: 200% 100%;
  animation: wid-shimmer 1.2s infinite linear;
}

@keyframes wid-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
</style>
