<template>
  <section
    aria-label="Database statistics"
    class="relative z-10 -mt-16 lg:-mt-20"
  >
    <div class="container mx-auto px-4">
      <div class="rounded-2xl bg-base-foreground shadow-xl shadow-black/5 ring-1 ring-base-border/40 overflow-hidden">
        <!-- Hero: valid species, curated vs. not yet -->
        <div class="wid-hero flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:gap-12">
          <div class="flex items-center gap-4 lg:w-[22rem] lg:shrink-0">
            <span
              class="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-color/10 text-primary-color dark:bg-secondary-color/10 dark:text-secondary-color"
            >
              <HomeIcon
                name="wasp"
                class="h-8 w-8"
              />
            </span>
            <div>
              <div class="text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-base-content leading-none">
                <span
                  v-if="hero.count === null"
                  class="wid-skeleton inline-block h-11 w-40 rounded align-middle"
                />
                <ClientOnly v-else>
                  <AnimateNumber :number="hero.count" />
                </ClientOnly>
              </div>
              <div class="mt-2 text-base text-base-content/70">
                Valid species of Ichneumonidae
              </div>
              <div
                v-if="hero.note"
                class="mt-0.5 text-sm text-base-content/50"
              >
                {{ hero.note }}
              </div>
            </div>
          </div>

          <div
            class="flex-1"
            :title="hero.split?.title"
          >
            <template v-if="hero.split">
              <div class="flex items-baseline justify-between gap-4">
                <span class="text-sm font-medium text-base-content/70">Species with a page in WID</span>
                <span class="text-2xl font-bold tabular-nums text-primary-color dark:text-sky-300">{{ hero.split.pct }}%</span>
              </div>
              <div class="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-amber-500 dark:bg-amber-400">
                <span
                  class="block h-full rounded-l-full border-r-[3px] border-base-foreground bg-primary-color dark:bg-sky-400 transition-[width] duration-700"
                  :style="{ width: hero.split.pct + '%' }"
                />
              </div>
              <div class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-base-content/60">
                <span class="inline-flex items-center gap-2">
                  <span class="h-2.5 w-2.5 rounded-full bg-primary-color dark:bg-sky-400" />
                  <b class="font-semibold text-base-content tabular-nums">{{ fmt(hero.split.curated) }}</b> curated, with a species page
                </span>
                <span class="inline-flex items-center gap-2">
                  <span class="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                  <b class="font-semibold text-base-content tabular-nums">{{ fmt(hero.split.rest) }}</b> names not yet checked
                </span>
              </div>
            </template>
            <div
              v-else
              class="wid-skeleton h-3.5 w-full rounded-full"
            />
          </div>
        </div>

        <!-- Compact row: everything else -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-t border-base-border/40">
          <div
            v-for="item in stats"
            :key="item.key"
            class="wid-stat flex items-center gap-3 px-5 py-4"
          >
            <span
              class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-color/10 text-primary-color dark:bg-secondary-color/10 dark:text-secondary-color"
            >
              <HomeIcon
                :name="item.icon"
                class="h-5 w-5"
              />
            </span>
            <div class="min-w-0">
              <div class="text-xl font-bold tracking-tight tabular-nums text-base-content leading-tight">
                <span
                  v-if="item.count === null"
                  class="wid-skeleton inline-block h-6 w-16 rounded align-middle"
                />
                <ClientOnly v-else>
                  <AnimateNumber :number="item.count" />
                </ClientOnly>
              </div>
              <div
                class="text-xs text-base-content/60 truncate"
                :title="item.note || item.label"
              >
                {{ item.label }}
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

const hero = computed(() => {
  const { validSpecies: all, curatedSpecies: curated, extantSpecies: extant } = counts.value
  return {
    count: all,
    note: extant === null ? '' : `${fmt(extant)} extant · ${fmt(all - extant)} fossil`,
    split:
      all && curated !== null
        ? {
            curated,
            rest: all - curated,
            pct: Math.round((curated / all) * 100),
            title: `${fmt(curated)} species curated by WID (with a species page); ${fmt(all - curated)} names imported but not yet checked`
          }
        : null
  }
})

const stats = computed(() => [
  { key: 'taxonNames', icon: 'label', label: 'Scientific names', count: counts.value.taxonNames, note: 'Scientific names, incl. synonyms and combinations' },
  { key: 'projectSources', icon: 'books', label: 'References', count: counts.value.projectSources },
  { key: 'citations', icon: 'quotes', label: 'Citations', count: counts.value.citations },
  { key: 'images', icon: 'camera', label: 'Images', count: counts.value.images },
  { key: 'collectionObjects', icon: 'pinned', label: 'Specimen records', count: counts.value.collectionObjects }
])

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
