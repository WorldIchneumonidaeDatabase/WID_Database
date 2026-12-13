<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Data & tools"
      title="Type depositories"
      subtitle="Where the type specimens recorded in WID are kept: holotypes, paratypes, lectotypes and the rest, institution by institution."
    />

    <section class="container mx-auto px-4 py-8 sm:py-10">
      <p
        v-if="loading"
        class="text-base-content/60"
      >
        Reading the specimen records from WID…
      </p>
      <p
        v-else-if="failed"
        class="rounded-xl bg-amber-50 p-5 text-amber-900 ring-1 ring-amber-200"
      >
        The specimen records could not be loaded right now. Please try again later.
      </p>

      <template v-else>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
          <div
            v-for="t in tiles"
            :key="t.label"
            class="rounded-xl bg-base-foreground p-4 ring-1 ring-base-border/40"
          >
            <div class="text-2xl font-bold tabular-nums">{{ t.value }}</div>
            <div class="mt-1 text-xs uppercase tracking-wider text-base-content/60">{{ t.label }}</div>
          </div>
        </div>
        <p class="mb-6 max-w-3xl text-sm text-base-content/70">
          Only type specimens already entered in WID as specimen records are counted here; many types are still known
          only from the literature. Institutions are listed by the code given on the record.
        </p>

        <VCard>
          <VCardHeader class="flex flex-wrap items-center gap-3">
            <h2 class="text-md mr-auto">Institutions ({{ nf(institutions.length) }})</h2>
            <input
              v-model="q"
              type="search"
              placeholder="Search a code or species…"
              class="rounded-md border border-base-border bg-base-background px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              class="text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
              @click="downloadAll"
            >
              Download all type records (CSV)
            </button>
          </VCardHeader>
          <VCardContent class="text-sm overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="text-left text-xs uppercase tracking-wider text-base-content/60">
                  <th class="py-2 pr-3">Institution</th>
                  <th class="py-2 pr-3 text-right">Type specimens</th>
                  <th class="py-2 pr-3 text-right">Species</th>
                  <th class="py-2">Kinds of type</th>
                </tr>
              </thead>
              <tbody>
                <template
                  v-for="inst in filtered"
                  :key="inst.code"
                >
                  <tr class="border-t border-base-border/40 align-top">
                    <td class="py-1.5 pr-3">
                      <button
                        type="button"
                        class="font-semibold text-primary-color dark:text-secondary-color hover:underline"
                        @click="openCode = openCode === inst.code ? '' : inst.code"
                      >
                        {{ openCode === inst.code ? '▾' : '▸' }} {{ inst.code }}
                      </button>
                      <a
                        v-if="inst.link"
                        :href="inst.link"
                        target="_blank"
                        rel="noopener"
                        class="ml-2 text-xs text-base-content/60 hover:underline"
                        >registry ↗</a
                      >
                    </td>
                    <td class="py-1.5 pr-3 text-right tabular-nums">{{ nf(inst.n) }}</td>
                    <td class="py-1.5 pr-3 text-right tabular-nums">{{ nf(inst.species.size) }}</td>
                    <td class="py-1.5">
                      <span
                        v-for="k in inst.kinds"
                        :key="k[0]"
                        class="dp-pill"
                        :class="k[0] === 'Holotype' && 'dp-holo'"
                        >{{ k[0] }} {{ k[1] }}</span
                      >
                    </td>
                  </tr>
                  <tr v-if="openCode === inst.code">
                    <td
                      colspan="4"
                      class="pb-4"
                    >
                      <ul class="dp-list">
                        <li
                          v-for="r in inst.records"
                          :key="r.id"
                        >
                          <span class="dp-kind">{{ r.kind }}</span>
                          <i>{{ r.name }}</i>
                          <span class="text-base-content/55">{{ ' ' + r.author }}</span>
                          <span
                            v-if="r.catalog"
                            class="text-base-content/55"
                          >
                            · {{ r.catalog }}</span
                          >
                        </li>
                      </ul>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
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
import { downloadCsv, getAll, nf, today } from './wid.js'

useHead({ title: 'Type depositories - World Ichneumonidae Database (WID)' })

const loading = ref(true)
const failed = ref(false)
const records = ref([])
const q = ref('')
const openCode = ref('')

const kindOf = (s) => {
  const t = String(s || '').trim().toLowerCase()
  if (!t) return ''
  return t.charAt(0).toUpperCase() + t.slice(1)
}

onMounted(async () => {
  try {
    const all = await getAll('/dwc_occurrences', {}, 1000)
    records.value = all
      .filter((r) => r.typeStatus && !/^(not|none|non)/i.test(r.typeStatus))
      .map((r) => ({
        id: r.id,
        kind: kindOf(String(r.typeStatus).split(/[|;]/)[0].split(/\s+of\s+/i)[0]),
        name: r.scientificName ? String(r.scientificName).replace(r.scientificNameAuthorship || '§', '').trim() : '',
        author: r.scientificNameAuthorship || '',
        code: (r.institutionCode || '').trim() || 'Unknown',
        link: /^https?:/.test(r.institutionID || '') ? r.institutionID : '',
        catalog: [r.catalogNumber].filter(Boolean).join(' '),
        country: r.country || ''
      }))
  } catch {
    failed.value = true
  }
  loading.value = false
})

const institutions = computed(() => {
  const by = new Map()
  for (const r of records.value) {
    if (!by.has(r.code)) by.set(r.code, { code: r.code, link: r.link, n: 0, species: new Set(), kindCount: {}, records: [] })
    const i = by.get(r.code)
    i.n++
    i.link ||= r.link
    i.species.add(r.name)
    i.kindCount[r.kind] = (i.kindCount[r.kind] || 0) + 1
    i.records.push(r)
  }
  const order = ['Holotype', 'Lectotype', 'Neotype', 'Syntype', 'Paratype', 'Paralectotype']
  return [...by.values()]
    .map((i) => ({
      ...i,
      kinds: Object.entries(i.kindCount).sort((a, b) => ((order.indexOf(a[0]) + 1) || 99) - ((order.indexOf(b[0]) + 1) || 99)),
      records: i.records.sort((a, b) => a.name.localeCompare(b.name))
    }))
    .sort((a, b) => b.n - a.n)
})

const filtered = computed(() => {
  const t = q.value.trim().toLowerCase()
  if (!t) return institutions.value
  return institutions.value.filter((i) => i.code.toLowerCase().includes(t) || i.records.some((r) => r.name.toLowerCase().includes(t)))
})

const tiles = computed(() => {
  const holo = records.value.filter((r) => r.kind === 'Holotype').length
  return [
    { label: 'Type specimens', value: nf(records.value.length) },
    { label: 'Holotypes', value: nf(holo) },
    { label: 'Institutions', value: nf(institutions.value.length) },
    { label: 'Largest holding', value: institutions.value[0]?.code || '–' }
  ]
})

function downloadAll() {
  downloadCsv(
    `WID_type_specimens_${today()}.csv`,
    ['institution', 'type_status', 'scientific_name', 'authorship', 'catalog_number', 'country', 'institution_id'],
    records.value.map((r) => [r.code, r.kind, r.name, r.author, r.catalog, r.country, r.link])
  )
}
</script>

<style scoped>
.dp-pill {
  display: inline-block;
  margin: 0 0.3rem 0.2rem 0;
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  font-size: 0.7rem;
  background: rgba(var(--color-base-border), 0.35);
}
.dp-holo {
  background: rgba(var(--color-primary), 0.15);
  font-weight: 600;
}
.dp-list {
  columns: 2 18rem;
  column-gap: 1.5rem;
  padding: 0.4rem 0 0 1.25rem;
}
.dp-list li {
  break-inside: avoid;
  padding: 0.05rem 0;
}
.dp-kind {
  display: inline-block;
  min-width: 5.5rem;
  font-size: 0.72rem;
  color: rgba(var(--color-base-content), 0.6);
}
</style>
