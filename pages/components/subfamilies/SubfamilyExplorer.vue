<template>
  <div>
    <!-- Summary -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="card in summary"
        :key="card.label"
        class="rounded-2xl bg-base-foreground p-5 ring-1 ring-base-border/40"
      >
        <div class="text-sm text-base-content/60">{{ card.label }}</div>
        <div class="mt-1 text-3xl font-bold tracking-tight tabular-nums text-base-content">
          <span
            v-if="card.value === null"
            class="wid-skeleton inline-block h-8 w-20 rounded"
          />
          <template v-else>{{ card.value }}</template>
        </div>
        <div
          v-if="card.note"
          class="mt-1 text-xs text-base-content/50"
        >
          {{ card.note }}
        </div>
        <div
          v-if="card.progress !== undefined"
          class="mt-3 h-1.5 rounded-full bg-base-muted/60 overflow-hidden"
        >
          <div
            class="h-full rounded-full bg-secondary-color transition-all duration-700"
            :style="{ width: card.progress + '%' }"
          />
        </div>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="mt-8 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
      <div class="relative w-full lg:max-w-xs">
        <HomeIcon
          name="search"
          class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/50 pointer-events-none"
        />
        <input
          v-model="query"
          type="search"
          placeholder="Filter subfamilies…"
          aria-label="Filter subfamilies by name"
          class="w-full rounded-lg bg-base-foreground ring-1 ring-base-border/60 focus:ring-2 focus:ring-primary-color outline-none border-0 py-2.5 pl-9 pr-3 text-sm text-base-content"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div
          class="inline-flex flex-wrap rounded-lg bg-base-foreground ring-1 ring-base-border/60 p-1 text-sm"
          role="group"
          aria-label="Filter by curation status"
        >
          <button
            v-for="opt in statusOptions"
            :key="opt.value"
            type="button"
            class="px-3 py-1.5 rounded-md font-medium transition-colors"
            :class="
              statusFilter === opt.value
                ? 'bg-primary-color text-primary-content'
                : 'text-base-content/70 hover:text-base-content'
            "
            :aria-pressed="statusFilter === opt.value"
            @click="statusFilter = opt.value"
          >
            {{ opt.label }}
            <span class="ml-1 opacity-70 tabular-nums">{{ opt.count }}</span>
          </button>
        </div>

        <label class="flex items-center gap-2 text-sm text-base-content/70">
          <span class="sr-only sm:not-sr-only">Sort by</span>
          <select
            v-model="sortKey"
            class="rounded-lg bg-base-foreground ring-1 ring-base-border/60 border-0 py-2 pl-3 pr-8 text-sm text-base-content focus:ring-2 focus:ring-primary-color"
          >
            <option value="name">Name (A–Z)</option>
            <option value="species">Valid species</option>
            <option value="coverage">Species coverage</option>
            <option value="genera">Valid genera</option>
            <option value="progress">Curation progress</option>
          </select>
        </label>
      </div>
    </div>

    <p
      v-if="updatedText"
      class="mt-4 text-xs text-base-content/50"
    >
      {{ updatedText }}
    </p>

    <p
      v-if="error"
      class="mt-4 text-sm text-amber-700 dark:text-amber-300"
    >
      Live counts could not be loaded from TaxonWorks right now. Curation
      status is still shown.
    </p>

    <!-- Column headings (desktop) -->
    <div
      class="hidden lg:grid wid-cols gap-x-4 mt-6 px-5 pb-2 text-xs font-semibold uppercase tracking-wider text-base-content/50"
      aria-hidden="true"
    >
      <span>Subfamily</span>
      <span class="text-right">Genera <span class="normal-case font-normal">(WID / world)</span></span>
      <span>Species <span class="normal-case font-normal">(curated + not yet, vs. world)</span></span>
      <span class="text-right">Images</span>
      <span>Curation</span>
      <span />
    </div>

    <!-- Rows -->
    <ul class="mt-3 lg:mt-0 flex flex-col gap-2">
      <li
        v-for="row in rows"
        :key="row.name"
        class="rounded-xl bg-base-foreground ring-1 ring-base-border/40 overflow-hidden transition-shadow"
        :class="{ 'shadow-md ring-primary-color/40': open[row.name] }"
      >
        <button
          type="button"
          class="w-full text-left p-4 lg:px-5 lg:py-3.5 grid wid-cols-mobile lg:wid-cols items-center gap-x-4 gap-y-2 hover:bg-base-muted/20 transition-colors"
          :aria-expanded="!!open[row.name]"
          @click="toggle(row.name)"
        >
          <!-- Name -->
          <span class="min-w-0 col-span-3 lg:col-span-1">
            <span class="block font-semibold text-base-content truncate">{{ row.name }}</span>
            <span class="block text-xs text-base-content/50 truncate">{{ row.notInWid ? 'Not in WID yet' : row.author || ' ' }}</span>
          </span>

          <!-- Genera: in WID vs. described in the world -->
          <span class="lg:text-right whitespace-nowrap text-sm tabular-nums">
            <span class="lg:hidden block text-[11px] uppercase tracking-wide text-base-content/50">Genera</span>
            <Num :value="row.genera" />
            <span
              v-if="row.worldGenera && !row.generaExceedsWorld && row.genera !== null"
              class="text-base-content/45"
              > / {{ row.worldApprox ? '~' : '' }}{{ fmt(row.worldGenera) }}</span
            >
          </span>

          <!-- Species: curated + not yet, against the described species of the world -->
          <span
            class="col-span-2 lg:col-span-1"
            :title="coverageTitle(row)"
          >
            <span class="lg:hidden block text-[11px] uppercase tracking-wide text-base-content/50">Species</span>
            <span class="flex items-baseline justify-between gap-2 text-sm tabular-nums">
              <span class="whitespace-nowrap">
                <Num :value="row.species" />
                <span
                  v-if="row.speciesNameOnly"
                  class="ml-1 text-xs text-amber-700 dark:text-amber-300"
                  >+{{ fmt(row.speciesNameOnly) }} not yet</span
                >
              </span>
              <span
                v-if="row.world"
                class="whitespace-nowrap text-xs text-base-content/50"
                >{{ row.coverage ?? 0 }}% of {{ row.worldApprox ? '~' : '' }}{{ fmt(row.bestTotal) }}</span
              >
            </span>
            <span
              v-if="row.world"
              class="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-base-muted/50"
            >
              <span
                class="block h-full bg-primary-color dark:bg-sky-400"
                :style="{ width: row.barCurated + '%' }"
              />
              <span
                class="block h-full bg-amber-500 dark:bg-amber-400"
                :style="{ width: row.barNotYet + '%' }"
              />
            </span>
          </span>

          <span class="lg:text-right">
            <span class="lg:hidden block text-[11px] uppercase tracking-wide text-base-content/50">Images</span>
            <Num :value="row.images" />
          </span>

          <!-- Curation -->
          <span class="col-span-3 lg:col-span-1 flex items-center gap-3">
            <span
              class="flex gap-1 flex-1"
              aria-hidden="true"
            >
              <span
                v-for="group in CURATION_GROUPS"
                :key="group.key"
                class="flex-1 h-2 rounded-full bg-base-muted/60 overflow-hidden"
                :title="`${group.label}: ${groupProgress(row.curation, group)}%`"
              >
                <span
                  class="block h-full rounded-full"
                  :class="barColor(groupProgress(row.curation, group))"
                  :style="{ width: groupProgress(row.curation, group) + '%' }"
                />
              </span>
            </span>
            <span
              class="text-xs font-semibold tabular-nums w-9 text-right"
              :class="pctColor(row.progress)"
            >
              {{ row.progress }}%
            </span>
          </span>

          <HomeIcon
            name="arrow"
            class="hidden lg:block h-4 w-4 text-base-content/40 transition-transform justify-self-end"
            :class="open[row.name] ? 'rotate-90' : ''"
          />
        </button>

        <!-- Details -->
        <div
          v-if="open[row.name]"
          class="border-t border-base-border/30 bg-base-background/60 p-4 lg:p-5"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-base-content/70">
              <span>All names: <Num :value="row.names" /></span>
              <span>Specimen records: <Num :value="row.specimens" /></span>
            </div>
            <span
              class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="statusPill(row.status)"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-current" />
              {{ row.status }}
            </span>
            <div class="flex gap-2 ml-auto">
              <RouterLink
                v-if="row.link"
                :to="row.link"
                class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ring-1 ring-base-border hover:bg-base-muted/40 text-base-content"
              >
                Overview
              </RouterLink>
              <RouterLink
                v-if="row.taxonLink"
                :to="row.taxonLink"
                class="inline-flex items-center gap-1.5 rounded-lg bg-primary-color px-3 py-2 text-sm font-semibold text-primary-content hover:opacity-90"
              >
                Open taxon page
                <HomeIcon
                  name="arrow"
                  class="h-4 w-4"
                />
              </RouterLink>
            </div>
          </div>

          <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div
              v-for="group in CURATION_GROUPS"
              :key="group.key"
              class="rounded-lg bg-base-foreground ring-1 ring-base-border/40 p-3"
            >
              <div class="flex items-center justify-between text-sm font-semibold text-base-content">
                {{ group.label }}
                <span
                  class="text-xs tabular-nums"
                  :class="pctColor(groupProgress(row.curation, group))"
                  >{{ groupProgress(row.curation, group) }}%</span
                >
              </div>
              <ul class="mt-2 space-y-1.5">
                <li
                  v-for="(label, key) in group.items"
                  :key="key"
                  class="flex items-start gap-2 text-xs text-base-content/75"
                >
                  <StateDot :state="taskState(row.curation?.[group.key]?.[key])" />
                  {{ label }}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </li>
    </ul>

    <p
      v-if="!rows.length"
      class="mt-6 text-center text-base-content/60"
    >
      No subfamilies match your filters.
    </p>

    <!-- Legend -->
    <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-base-content/60">
      <span class="flex items-center gap-1.5"><StateDot state="done" /> Complete</span>
      <span class="flex items-center gap-1.5"><StateDot state="progress" /> In progress</span>
      <span class="flex items-center gap-1.5"><StateDot state="todo" /> Not started</span>
      <span>
        World totals after
        <span :title="WORLD_SPECIES_SOURCE.full">{{ WORLD_SPECIES_SOURCE.short }}</span><template v-if="otherSources.length">
          and {{ otherSources.join('; ') }}</template
        >; where WID already has more, WID's count is used instead.
      </span>
      <span>
        Curation bars, left to right:
        {{ CURATION_GROUPS.map((g) => g.label).join(' · ') }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, h, reactive, ref } from 'vue'
import HomeIcon from '../Home/HomeIcon.vue'
import { useSubfamilyStats } from './useSubfamilyStats.js'
import WORLD_SPECIES, { WORLD_SPECIES_SOURCE } from './data/worldSpecies.js'
import {
  CURATION_GROUPS,
  groupProgress,
  itemProgress,
  statusFromProgress,
  taskState
} from './curation.js'

const props = defineProps({
  items: { type: Array, required: true }
})

const { stats, loading, error, generated } = useSubfamilyStats()
const updatedText = computed(() => {
  if (loading.value) return 'Counting from TaxonWorks…'
  if (!generated.value) return ''
  const d = new Date(generated.value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return `Counts updated ${d} · refreshed every night from TaxonWorks`
})

/* Small presentational helpers */
const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : '—')

const Num = (p) =>
  p.value === null || p.value === undefined
    ? loading.value
      ? h('span', { class: 'wid-skeleton inline-block h-4 w-10 rounded align-middle' })
      : h('span', { class: 'text-base-content/40' }, '—')
    : h('span', { class: 'tabular-nums text-sm text-base-content' }, fmt(p.value))
Num.props = ['value']

const StateDot = (p) => {
  const map = {
    done: ['bg-emerald-500 text-white', '✓'],
    progress: ['bg-amber-400 text-amber-950', '…'],
    todo: ['bg-base-muted text-base-content/50', '–']
  }
  const [cls, glyph] = map[p.state]
  return h(
    'span',
    {
      class: `inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold leading-none ${cls}`,
      'aria-label': p.state === 'done' ? 'Complete' : p.state === 'progress' ? 'In progress' : 'Not started'
    },
    glyph
  )
}
StateDot.props = ['state']

const barColor = (p) => (p >= 100 ? 'bg-emerald-500' : p > 0 ? 'bg-amber-400' : 'bg-transparent')
const pctColor = (p) =>
  p >= 100 ? 'text-emerald-600 dark:text-emerald-400' : p > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-base-content/40'
const statusPill = (s) =>
  s === 'Complete'
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300'
    : s === 'In progress'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'
      : 'bg-base-muted text-base-content/70'

/* Merge curation data (local files) with live counts (TaxonWorks) */
const merged = computed(() => {
  const curationByName = Object.fromEntries(props.items.map((i) => [i.id, i]))
  const names = new Set([...Object.keys(curationByName), ...Object.keys(stats.value)])

  return [...names].map((name) => {
    const curation = curationByName[name] || {}
    const notInWid = !loading.value && !stats.value[name] && !error.value
    const live = stats.value[name] || (notInWid ? { genera: 0, species: 0, speciesNameOnly: 0, names: 0, specimens: 0, images: 0 } : {})
    const progress = itemProgress(curation)
    const world = WORLD_SPECIES[name] || null
    const species = live.species ?? null
    const notYet = live.speciesNameOnly || 0
    const total = world?.species ? Math.max(world.species, (species || 0) + notYet) : null
    const curatedPct = total ? Math.round(((species || 0) / total) * 100) : 0
    return {
      notInWid,
      barCurated: curatedPct,
      barNotYet: total ? Math.min(100 - curatedPct, Math.round((notYet / total) * 100)) : 0,
      world: world?.species ?? null,
      // WID already has as many or more species than the published total:
      // that figure is out of date, so treat WID's own count as the best total.
      exceedsWorld: !!world?.species && species !== null && species > world.species,
      worldGenera: world?.genera ?? null,
      generaExceedsWorld: !!world?.genera && live.genera != null && live.genera > world.genera,
      bestTotal: total,
      worldApprox: !!world?.approx,
      worldNote: world?.note || '',
      worldSource: world?.source || '',
      coverage:
        total && species !== null ? Math.min(100, Math.round((species / total) * 100)) : null,
      name,
      curation,
      author: live.author || '',
      genera: live.genera ?? null,
      species: live.species ?? null,
      speciesNameOnly: live.speciesNameOnly ?? null,
      names: live.names ?? null,
      specimens: live.specimens ?? null,
      images: live.images ?? null,
      progress,
      status: statusFromProgress(progress),
      link: `/subfamilies/${name}`,
      taxonLink: live.otuId ? `/otus/${live.otuId}/overview` : curation.widLink || ''
    }
  })
})

// Non-default sources, e.g. "D. Dal Pos (WID), 2026 (Phygadeuontinae, Sisyrostolinae)"
const otherSources = computed(() => {
  const bySource = {}
  merged.value.forEach((r) => {
    if (r.worldSource) (bySource[r.worldSource] ||= []).push(r.name)
  })
  return Object.entries(bySource).map(([src, names]) => `${src} (${names.join(', ')})`)
})

const coverageTitle = (row) => {
  if (!row.world) return 'No world total available'
  if (row.exceedsWorld) return `WID has ${fmt(row.species)} curated valid species`
  if (row.species === null) return ''
  const extra = row.speciesNameOnly ? ` (+${fmt(row.speciesNameOnly)} names not yet curated)` : ''
  return `WID has ${fmt(row.species)} curated${extra} of ${row.worldApprox ? 'about ' : ''}${fmt(row.bestTotal)} described species (${row.coverage}%)${row.worldNote ? ' — ' + row.worldNote : ''}${row.worldSource ? ' — total: ' + row.worldSource : ''}`
}

/* Filters & sorting */
const query = ref('')
const statusFilter = ref('all')
const sortKey = ref('name')

const statusOptions = computed(() => {
  const c = (s) => merged.value.filter((r) => r.status === s).length
  return [
    { value: 'all', label: 'All', count: merged.value.length },
    { value: 'Complete', label: 'Complete', count: c('Complete') },
    { value: 'In progress', label: 'In progress', count: c('In progress') },
    { value: 'Not started', label: 'Not started', count: c('Not started') }
  ]
})

const rows = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = merged.value.filter(
    (r) =>
      (!q || r.name.toLowerCase().includes(q)) &&
      (statusFilter.value === 'all' || r.status === statusFilter.value)
  )
  const by = sortKey.value
  return list.sort((a, b) => {
    if (by === 'name') return a.name.localeCompare(b.name)
    return (b[by] ?? -1) - (a[by] ?? -1) || a.name.localeCompare(b.name)
  })
})

/* Expand / collapse */
const open = reactive({})
const toggle = (name) => (open[name] = !open[name])

/* Summary cards */
const sum = (key) => {
  const vals = merged.value.map((r) => r[key])
  if (loading.value && vals.every((v) => v === null)) return null
  return vals.reduce((s, v) => s + (v || 0), 0)
}

const overallProgress = computed(() => {
  const list = merged.value
  return list.length ? Math.round(list.reduce((s, r) => s + r.progress, 0) / list.length) : 0
})

// Count in WID vs. described in the world, for species or genera. Where WID
// already has more than the published total, WID's own count is used.
function coverage(key, worldKey) {
  const rows = merged.value.filter((r) => r[worldKey])
  const loadingNow = loading.value && rows.every((r) => r[key] === null)
  const world = rows.reduce((n, r) => n + Math.max(r[worldKey], r[key] || 0), 0)
  const inWid = rows.reduce((n, r) => n + (r[key] || 0), 0)
  const missing = merged.value.filter((r) => !r[worldKey]).map((r) => r.name)
  return { loadingNow, world, inWid, missing, pct: world ? Math.round((inWid / world) * 100) : 0 }
}

function coverageCard(label, key, worldKey, noun) {
  const total = sum(key)
  const c = coverage(key, worldKey)
  return {
    label,
    value: total === null ? null : fmt(total),
    note: c.loadingNow
      ? 'Live from TaxonWorks'
      : `${c.pct}% of ~${fmt(c.world)} described ${noun}` +
        (c.missing.length ? ` (excl. ${c.missing.join(', ')})` : ''),
    progress: c.loadingNow ? undefined : c.pct
  }
}

const summary = computed(() => {
  return [
    { label: 'Subfamilies', value: merged.value.length, note: 'Recognised in WID' },
    coverageCard('Valid genera', 'genera', 'worldGenera', 'genera'),
    (() => {
      const card = coverageCard('Curated species', 'species', 'world', 'species')
      const nameOnly = sum('speciesNameOnly')
      if (nameOnly) card.note += ` · +${fmt(nameOnly)} names not yet curated`
      return card
    })(),
    {
      label: 'Curation checklist',
      value: `${overallProgress.value}%`,
      note: 'Average of the tasks done per subfamily',
      progress: overallProgress.value
    }
  ]
})
</script>

<style scoped>
.wid-cols-mobile {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

@media (min-width: 1024px) {
  .lg\:wid-cols,
  .wid-cols {
    grid-template-columns:
      minmax(10rem, 1.3fr) 9rem minmax(15rem, 2.4fr) 4.5rem
      minmax(9rem, 1.3fr) 1rem;
  }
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
