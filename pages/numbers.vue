<template>
  <!-- Public "WID in numbers": what the database holds, how it grew and how it is used.
       The editors' version, with the requests they receive, is /impact (not in the menu). -->
  <div class="wid-home bg-base-background pb-16">
    <PageHeader
      eyebrow="About WID"
      title="WID in numbers"
      subtitle="What the World Ichneumonidae Database holds, how it has grown and how much it is used. All figures are live."
    >
      <div class="h-14 lg:h-16" />
    </PageHeader>

    <HomeStats />

    <!-- History of description and growth of WID -->
    <section class="container mx-auto px-4 mt-14">
      <h2 class="wn-h2">Two centuries of Darwin wasp taxonomy</h2>
      <p class="mt-2 max-w-3xl text-sm text-base-content/65">
        Valid species of Ichneumonidae in WID by the decade in which they were described.
      </p>
      <div
        v-if="!history"
        class="mt-6 h-40 rounded-2xl bg-base-foreground ring-1 ring-base-border/40 animate-pulse"
      />
      <div
        v-else
        class="mt-6 rounded-2xl bg-base-foreground p-5 sm:p-6 ring-1 ring-base-border/40"
      >
        <div
          class="wn-chart"
          role="img"
          :aria-label="`Valid species described per decade, ${history.decades[0]?.decade}–${history.decades.at(-1)?.decade}`"
        >
          <div
            v-for="d in history.decades"
            :key="d.decade"
            class="wn-col"
            :title="`${d.decade}s: ${nf(d.count)} species`"
          >
            <span
              class="wn-bar"
              :style="{ height: d.pct + '%' }"
            />
          </div>
        </div>
        <div class="wn-axis">
          <span
            v-for="t in history.ticks"
            :key="t.decade"
            :style="{ left: t.left + '%' }"
            >{{ t.decade }}</span
          >
        </div>
        <p class="mt-3 text-sm text-base-content/75">
          Busiest decade: <strong>{{ history.peak.decade }}s</strong> ({{ nf(history.peak.count) }} species).
          Most species described by
          <template
            v-for="(a, i) in history.authors"
            :key="a.name"
            ><strong>{{ a.name }}</strong> ({{ nf(a.count) }}){{ i < history.authors.length - 1 ? ', ' : '.' }}</template
          >
        </p>
      </div>
    </section>

    <!-- Subfamilies -->
    <section
      v-if="subfamilies.length"
      class="container mx-auto px-4 mt-14"
    >
      <h2 class="wn-h2">The largest subfamilies in WID</h2>
      <p class="mt-2 max-w-3xl text-sm text-base-content/65">
        Valid species per subfamily: checked, with a species page, and names imported but not yet checked.
        <RouterLink
          to="/subfamilies"
          class="font-semibold text-primary-color dark:text-secondary-color hover:underline"
          >Compare all subfamilies →</RouterLink
        >
      </p>
      <ul class="mt-6 rounded-2xl bg-base-foreground p-5 sm:p-6 ring-1 ring-base-border/40 space-y-2 text-sm">
        <li
          v-for="s in subfamilies"
          :key="s.name"
          class="grid grid-cols-[9.5rem_1fr_5rem] items-center gap-3"
        >
          <RouterLink
            :to="`/subfamilies/${s.name}`"
            class="truncate text-base-content hover:underline"
            >{{ s.name }}</RouterLink
          >
          <span class="flex h-3 overflow-hidden rounded bg-base-muted/40">
            <span
              class="block h-3 bg-primary-color dark:bg-sky-400"
              :style="{ width: (s.species / maxSub) * 100 + '%' }"
              :title="`${nf(s.species)} checked`"
            />
            <span
              class="block h-3 bg-amber-500 dark:bg-amber-400"
              :style="{ width: (s.notYet / maxSub) * 100 + '%' }"
              :title="`${nf(s.notYet)} not yet checked`"
            />
          </span>
          <span class="text-right font-semibold tabular-nums">{{ nf(s.species + s.notYet) }}</span>
        </li>
      </ul>
      <p class="mt-2 flex gap-4 text-xs text-base-content/60">
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-primary-color dark:bg-sky-400" /> checked, with a species page</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-amber-500 dark:bg-amber-400" /> not yet checked</span>
      </p>
    </section>

    <!-- Visits -->
    <section class="container mx-auto px-4 mt-14">
      <h2 class="wn-h2">Visits to the website</h2>
      <p class="mt-2 max-w-3xl text-sm text-base-content/65">
        From Cloudflare, which serves worldichneumonidae.com<template v-if="visits?.since">,
          {{ dayName(visits.since) }} to {{ dayName(visits.until) }}</template
        >. A visit is counted each time someone opens the site. Automated traffic is included, so treat the numbers as
        approximate.
      </p>
      <p
        v-if="!visits || visits.error"
        class="mt-6 text-sm text-base-content/60"
      >
        {{ visitsState === 'loading' ? 'Loading…' : 'Visit counts are not available right now.' }}
      </p>
      <template v-else>
        <div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            v-for="tile in visitTiles"
            :key="tile.label"
            class="rounded-2xl bg-base-foreground p-5 ring-1 ring-base-border/40"
          >
            <div class="text-3xl font-bold tabular-nums text-base-content">{{ tile.value }}</div>
            <div class="mt-1 text-sm font-medium text-base-content/80">{{ tile.label }}</div>
            <div
              v-if="tile.note"
              class="mt-0.5 text-xs text-base-content/55"
            >
              {{ tile.note }}
            </div>
          </div>
        </div>
        <div class="mt-6 grid gap-6 lg:grid-cols-3">
          <div class="lg:col-span-2 rounded-2xl bg-base-foreground p-5 sm:p-6 ring-1 ring-base-border/40">
            <h3 class="text-base font-semibold text-base-content">Visits per month</h3>
            <ul class="mt-4 space-y-2 text-sm">
              <li
                v-for="m in visits.months"
                :key="m.month"
                class="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-3"
              >
                <span class="text-base-content/70">{{ shortMonth(m.month) }}</span>
                <span class="h-3 rounded bg-base-muted/40">
                  <span
                    class="block h-3 rounded bg-primary-color dark:bg-sky-400"
                    :style="{ width: `${(m.pageViews / maxMonthVisits) * 100}%` }"
                  />
                </span>
                <span class="text-right font-semibold tabular-nums text-base-content">{{ nf(m.pageViews) }}</span>
              </li>
            </ul>
          </div>
          <div class="rounded-2xl bg-base-foreground p-5 sm:p-6 ring-1 ring-base-border/40">
            <h3 class="text-base font-semibold text-base-content">Where the visitors are</h3>
            <ul class="mt-4 space-y-2 text-sm">
              <li
                v-for="c in visits.countries"
                :key="c.code"
              >
                <div class="flex justify-between gap-3 text-base-content/80">
                  <span>{{ countryName(c.code) }}</span><span class="font-semibold tabular-nums text-base-content">{{ c.share }}%</span>
                </div>
                <div class="mt-1 h-2 rounded bg-base-muted/50">
                  <div
                    class="h-2 rounded bg-primary-color/70 dark:bg-sky-400/70"
                    :style="{ width: `${(c.share / visits.countries[0].share) * 100}%` }"
                  />
                </div>
              </li>
            </ul>
          </div>
        </div>
      </template>
    </section>

    <section class="container mx-auto px-4 mt-14">
      <p class="max-w-3xl text-sm text-base-content/65">
        Using WID in a paper or a report? See
        <RouterLink
          to="/cite"
          class="font-semibold text-primary-color dark:text-secondary-color hover:underline"
          >how to cite it</RouterLink
        >.
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { makeAPIRequest } from '@/utils/request'
import { INBOX_ENDPOINT } from '@/components/Inbox/useInbox.js'
import PageHeader from './components/Home/PageHeader.vue'
import HomeStats from './components/Home/HomeStats.vue'
import { useSubfamilyStats } from './components/subfamilies/useSubfamilyStats.js'

const FAMILY = 762910
const SPECIES = 'NomenclaturalRank::Iczn::SpeciesGroup::Species'
const nf = (n) => Number(n || 0).toLocaleString('en-US')

// ---- history: valid species per decade of description, and the busiest authors ----
const history = ref(null)
async function loadHistory() {
  try {
    const rows = []
    for (let page = 1; ; page++) {
      const { data, headers } = await makeAPIRequest.get('/taxon_names.json', {
        params: { taxon_name_id: [FAMILY], descendants: true, validity: true, rank: [SPECIES], per: 2000, page }
      })
      rows.push(...data)
      if (!data.length || rows.length >= (Number(headers['pagination-total']) || 0)) break
    }
    const dec = {}
    const auth = {}
    for (const s of rows) {
      if (s.year) dec[Math.floor(s.year / 10) * 10] = (dec[Math.floor(s.year / 10) * 10] || 0) + 1
      String(s.cached_author || '')
        .split(/\s*(?:&|,|\band\b)\s*/)
        .map((a) => a.trim())
        .filter((a) => a.length > 1)
        .forEach((a) => (auth[a] = (auth[a] || 0) + 1))
    }
    const keys = Object.keys(dec).map(Number).sort((a, b) => a - b)
    const max = Math.max(...Object.values(dec))
    const decades = []
    for (let d = keys[0]; d <= keys.at(-1); d += 10) {
      const count = dec[d] || 0
      decades.push({ decade: d, count, pct: count ? Math.max(2, Math.round((count / max) * 100)) : 0 })
    }
    const ticks = decades
      .map((b, i) => ({ decade: b.decade, left: ((i + 0.5) / decades.length) * 100 }))
      .filter((t) => t.decade % 50 === 0)
    history.value = {
      decades,
      ticks,
      peak: [...decades].sort((a, b) => b.count - a.count)[0],
      authors: Object.entries(auth)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }))
    }
  } catch {
    history.value = null
  }
}

// ---- subfamilies, from the same counts as the Subfamilies page ----
const { stats } = useSubfamilyStats()
const subfamilies = computed(() =>
  Object.entries(stats.value || {})
    .map(([name, s]) => ({ name, species: s.species || 0, notYet: s.speciesNameOnly || 0 }))
    .filter((s) => s.species + s.notYet > 0)
    .sort((a, b) => b.species + b.notYet - (a.species + a.notYet))
    .slice(0, 12)
)
const maxSub = computed(() => Math.max(1, ...subfamilies.value.map((s) => s.species + s.notYet)))

// ---- visits (Cloudflare), from the inbox Worker's public statistics ----
const visits = ref(null)
const visitsState = ref(INBOX_ENDPOINT ? 'loading' : 'off')
async function loadVisits() {
  if (!INBOX_ENDPOINT) return
  try {
    const res = await fetch(INBOX_ENDPOINT.replace(/\/request\/?$/, '') + '/stats', { cache: 'no-cache' })
    const data = await res.json()
    visits.value = data?.visits || null
    visitsState.value = 'ok'
  } catch {
    visitsState.value = 'error'
  }
}
const maxMonthVisits = computed(() => Math.max(1, ...(visits.value?.months || []).map((m) => m.pageViews)))
const monthName = (ym) =>
  new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortMonth = (ym) =>
  new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })
const dayName = (d) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
const countryName = (code) => {
  try {
    return regionNames?.of(code) || code
  } catch {
    return code
  }
}
const visitTiles = computed(() => {
  const v = visits.value
  if (!v || v.error) return []
  const months = v.months || []
  const full = months.length > 1 ? months[months.length - 2] : months[0]
  return [
    { label: 'Visits', value: nf(v.pageViews), note: `last ${nf(v.days)} days` },
    { label: 'Visitors per day', value: nf(v.avgDailyVisitors), note: 'average' },
    { label: `Visits in ${full ? monthName(full.month) : '—'}`, value: nf(full?.pageViews), note: 'last full month' },
    { label: 'Countries', value: nf(v.countries?.length), note: 'among the top sources of visits' }
  ]
})

onMounted(() => {
  loadHistory()
  loadVisits()
})
</script>

<style scoped>
.wn-h2 {
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: rgb(var(--color-base-content));
}
.wn-chart {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 160px;
  border-bottom: 1px solid rgba(var(--color-base-border), 0.7);
}
.wn-col {
  flex: 1 1 0;
  height: 100%;
  display: flex;
  align-items: flex-end;
}
.wn-col:hover .wn-bar {
  opacity: 0.75;
}
.wn-bar {
  display: block;
  width: 100%;
  border-radius: 3px 3px 0 0;
  background: rgb(var(--color-primary));
}
:global(.dark) .wn-bar {
  background: #38bdf8;
}
.wn-axis {
  position: relative;
  height: 1.2rem;
  font-size: 0.72rem;
  color: rgba(var(--color-base-content), 0.55);
}
.wn-axis span {
  position: absolute;
  top: 0.2rem;
  transform: translateX(-50%);
}
</style>
