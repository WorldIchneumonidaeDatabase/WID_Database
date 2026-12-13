<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Literature"
      title="Who described Ichneumonidae"
      subtitle="Every author of a currently valid species of Ichneumonidae in WID, with how many species they described and when."
    />

    <section class="container mx-auto px-4 py-8 sm:py-10">
      <p
        v-if="loading"
        class="text-base-content/60"
      >
        Reading all valid species from WID… {{ loadedNote }}
      </p>
      <p
        v-else-if="failed"
        class="rounded-xl bg-amber-50 p-5 text-amber-900 ring-1 ring-amber-200"
      >
        The species could not be loaded right now. Please try again later.
      </p>

      <template v-else>
        <!-- top describers -->
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-8">
          <div
            v-for="t in tiles"
            :key="t.label"
            class="rounded-xl bg-base-foreground p-4 ring-1 ring-base-border/40"
          >
            <div class="text-2xl font-bold tabular-nums">{{ t.value }}</div>
            <div class="mt-1 text-xs uppercase tracking-wider text-base-content/60">{{ t.label }}</div>
          </div>
        </div>

        <VCard class="mb-8">
          <VCardHeader><h2 class="text-md">The 15 most prolific describers</h2></VCardHeader>
          <VCardContent>
            <ul class="au-bars">
              <li
                v-for="a in authors.slice(0, 15)"
                :key="a.name"
                :title="`${a.name}: ${a.count} valid species (${a.first}–${a.last})`"
              >
                <button
                  type="button"
                  class="au-name hover:underline"
                  @click="open(a)"
                >
                  {{ a.name }}
                </button>
                <span class="au-track"><span
                  class="au-bar"
                  :style="{ width: (a.count / authors[0].count) * 100 + '%' }"
                /></span>
                <span class="au-n tabular-nums">{{ nf(a.count) }}</span>
              </li>
            </ul>
            <p class="mt-3 text-xs text-base-content/60">
              Counts are currently valid species (synonyms excluded). A species with two authors counts for each.
            </p>
          </VCardContent>
        </VCard>

        <VCard>
          <VCardHeader class="flex flex-wrap items-center gap-3">
            <h2 class="text-md mr-auto">All authors ({{ nf(authors.length) }})</h2>
            <input
              v-model="q"
              type="search"
              placeholder="Search an author…"
              class="rounded-md border border-base-border bg-base-background px-3 py-1.5 text-sm"
            />
            <select
              v-model="sort"
              class="rounded-md border border-base-border bg-base-background px-2 py-1.5 text-sm"
            >
              <option value="count">Most species</option>
              <option value="name">Name (A–Z)</option>
              <option value="first">First description</option>
              <option value="last">Most recent</option>
            </select>
            <button
              type="button"
              class="text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
              @click="downloadAll"
            >
              Download (CSV)
            </button>
          </VCardHeader>
          <VCardContent class="text-sm">
            <table class="w-full">
              <thead>
                <tr class="text-left text-xs uppercase tracking-wider text-base-content/60">
                  <th class="py-2 pr-3">Author</th>
                  <th class="py-2 pr-3 text-right">Valid species</th>
                  <th class="py-2 pr-3 hidden sm:table-cell">Active</th>
                  <th class="py-2 hidden md:table-cell">Busiest year</th>
                </tr>
              </thead>
              <tbody>
                <template
                  v-for="a in shown"
                  :key="a.name"
                >
                  <tr class="border-t border-base-border/40">
                    <td class="py-1.5 pr-3">
                      <button
                        type="button"
                        class="font-medium text-primary-color dark:text-secondary-color hover:underline"
                        @click="toggle(a)"
                      >
                        {{ openName === a.name ? '▾' : '▸' }} {{ a.name }}
                      </button>
                    </td>
                    <td class="py-1.5 pr-3 text-right tabular-nums">{{ nf(a.count) }}</td>
                    <td class="py-1.5 pr-3 hidden sm:table-cell tabular-nums">
                      {{ a.first === a.last ? a.first : `${a.first}–${a.last}` }}
                    </td>
                    <td class="py-1.5 hidden md:table-cell tabular-nums">{{ a.peak }} ({{ a.peakN }})</td>
                  </tr>
                  <tr v-if="openName === a.name">
                    <td
                      colspan="4"
                      class="pb-4"
                    >
                      <ul class="au-species">
                        <li
                          v-for="s in a.species"
                          :key="s.id"
                          class="[&_i]:italic"
                        >
                          <RouterLink
                            v-if="pages.get(s.id)"
                            :to="{ name: 'otus-id-overview', params: { id: pages.get(s.id) } }"
                            class="hover:underline"
                            ><span v-html="s.html"
                          /></RouterLink>
                          <span
                            v-else
                            v-html="s.html"
                          />
                          <span class="text-base-content/55">{{ ' ' + s.ay }}</span>
                        </li>
                      </ul>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
            <button
              v-if="filtered.length > shown.length"
              type="button"
              class="mt-3 text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
              @click="limit += 200"
            >
              Show more ({{ nf(filtered.length - shown.length) }} left)
            </button>
          </VCardContent>
        </VCard>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useHead } from '@unhead/vue'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import { authorYear, downloadCsv, nf, otusOf, peopleOf, today, validSpecies } from './wid.js'

useHead({ title: 'Who described Ichneumonidae - World Ichneumonidae Database (WID)' })

const loading = ref(true)
const failed = ref(false)
const loadedNote = ref('')
const authors = ref([])
const nSpecies = ref(0)
const q = ref('')
const sort = ref('count')
const limit = ref(200)
const openName = ref('')
const pages = ref(new Map())

onMounted(async () => {
  try {
    const { all } = await validSpecies()
    nSpecies.value = all.length
    const by = new Map()
    for (const t of all) {
      const { author, year } = authorYear(t)
      const s = { id: t.id, html: t.cached_html || t.cached, name: t.cached, ay: t.cached_author_year || '', year }
      for (const p of new Set(peopleOf(author))) {
        if (!by.has(p)) by.set(p, [])
        by.get(p).push(s)
      }
    }
    authors.value = [...by.entries()]
      .map(([name, species]) => {
        const years = species.map((s) => s.year).filter(Boolean)
        const perYear = {}
        for (const y of years) perYear[y] = (perYear[y] || 0) + 1
        const [peak, peakN] = Object.entries(perYear).sort((a, b) => b[1] - a[1])[0] || ['–', 0]
        return {
          name,
          species: species.sort((a, b) => (a.year || 0) - (b.year || 0) || a.name.localeCompare(b.name)),
          count: species.length,
          first: years.length ? Math.min(...years) : '–',
          last: years.length ? Math.max(...years) : '–',
          peak,
          peakN
        }
      })
      .sort((a, b) => b.count - a.count)
  } catch {
    failed.value = true
  }
  loading.value = false
})

const tiles = computed(() => {
  const recent = authors.value.filter((a) => Number(a.last) >= new Date().getFullYear() - 10).length
  return [
    { label: 'Valid species', value: nf(nSpecies.value) },
    { label: 'Authors', value: nf(authors.value.length) },
    { label: 'Active in the last 10 years', value: nf(recent) },
    { label: 'Most prolific', value: authors.value[0]?.name || '–' }
  ]
})

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase()
  const list = term ? authors.value.filter((a) => a.name.toLowerCase().includes(term)) : authors.value.slice()
  const num = (v) => (typeof v === 'number' ? v : 9999)
  if (sort.value === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
  else if (sort.value === 'first') list.sort((a, b) => num(a.first) - num(b.first))
  else if (sort.value === 'last') list.sort((a, b) => (Number(b.last) || 0) - (Number(a.last) || 0))
  return list
})
const shown = computed(() => filtered.value.slice(0, limit.value))

async function toggle(a) {
  if (openName.value === a.name) {
    openName.value = ''
    return
  }
  openName.value = a.name
  const missing = a.species.map((s) => s.id).filter((id) => !pages.value.has(id))
  if (!missing.length) return
  try {
    const found = await otusOf(missing)
    const next = new Map(pages.value)
    for (const id of missing) next.set(id, found.get(id) || 0)
    pages.value = next
  } catch {}
}
function open(a) {
  q.value = a.name
  toggle(a)
}

function downloadAll() {
  downloadCsv(
    `WID_authors_${today()}.csv`,
    ['author', 'valid_species', 'first_year', 'last_year', 'busiest_year', 'species_in_busiest_year'],
    filtered.value.map((a) => [a.name, a.count, a.first, a.last, a.peak, a.peakN])
  )
}
</script>

<style scoped>
.au-bars li {
  display: grid;
  grid-template-columns: 9rem 1fr 3.5rem;
  align-items: center;
  gap: 0.75rem;
  padding: 0.2rem 0;
  font-size: 0.85rem;
}
.au-name {
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.au-track {
  height: 0.6rem;
}
.au-bar {
  display: block;
  height: 100%;
  border-radius: 0 4px 4px 0;
  background: rgb(var(--color-primary));
}
:global(.dark) .au-bar {
  background: #38bdf8;
}
.au-n {
  text-align: right;
  color: rgba(var(--color-base-content), 0.75);
}
.au-species {
  columns: 2 16rem;
  column-gap: 1.5rem;
  padding: 0.5rem 0 0 1.25rem;
}
.au-species li {
  break-inside: avoid;
}
</style>
