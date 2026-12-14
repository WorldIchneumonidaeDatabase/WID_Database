<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Data & tools"
      title="Browse by host"
      subtitle="Which ichneumonids attack which insects (and other associates), grouped by the host's order and family."
    />

    <section class="container mx-auto px-4 py-8 sm:py-10">
      <p class="mb-6 max-w-3xl rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-900 ring-1 ring-sky-200 dark:bg-sky-950/40 dark:text-sky-100 dark:ring-sky-800">
        These are the associations recorded in WID so far, not everything published in the literature. Host records are
        being added; if you know of a published record that is missing, please
        <RouterLink
          to="/report-error"
          class="font-semibold underline"
          >tell us</RouterLink
        >.
      </p>

      <p
        v-if="loading"
        class="text-base-content/60"
      >
        Reading the associations from WID…
      </p>
      <p
        v-else-if="!records.length"
        class="text-base-content/60"
      >
        No associations could be loaded right now.
      </p>

      <template v-else>
        <div class="mb-4 flex flex-wrap items-center gap-3">
          <input
            v-model="q"
            type="search"
            placeholder="Search a host, family or ichneumonid…"
            class="w-full max-w-md rounded-md border border-base-border bg-base-foreground px-3 py-2 text-sm"
          />
          <span
            v-if="q.trim()"
            class="text-sm text-base-content/60"
            >{{ filtered.length }} of {{ records.length }} records</span
          >
        </div>
        <div class="mb-6 flex flex-wrap items-center gap-2">
          <button
            v-for="o in orders"
            :key="o.name"
            type="button"
            class="hs-chip"
            :class="o.name === active && 'hs-on'"
            @click="active = active === o.name ? '' : o.name"
          >
            <span
              class="hs-dot"
              :style="{ background: colorOf(o.name) }"
            />
            {{ o.name }} <span class="opacity-60">{{ o.n }}</span>
          </button>
          <button
            type="button"
            class="ml-auto text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
            @click="downloadAll"
          >
            Download (CSV)
          </button>
        </div>

        <p
          v-if="!shownOrders.length"
          class="text-base-content/60"
        >
          Nothing matches “{{ q }}”.
        </p>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <VCard
            v-for="o in shownOrders"
            :key="o.name"
          >
            <VCardHeader class="flex items-center gap-2">
              <span
                class="hs-dot"
                :style="{ background: colorOf(o.name) }"
              />
              <h2 class="text-md">{{ o.name }}</h2>
              <span class="ml-auto text-xs text-base-content/60">{{ o.n }} record{{ o.n === 1 ? '' : 's' }}</span>
            </VCardHeader>
            <VCardContent class="text-sm">
              <div
                v-for="f in o.families"
                :key="f.name"
                class="mb-3"
              >
                <h3 class="text-xs font-semibold uppercase tracking-wider text-base-content/60">{{ f.name }}</h3>
                <ul>
                  <li
                    v-for="h in f.hosts"
                    :key="h.text"
                    class="py-0.5 [&_i]:italic"
                  >
                    <span v-html="h.html" />
                    <span class="text-base-content/55"> ← </span>
                    <template
                      v-for="(w, i) in h.wasps"
                      :key="w.text"
                    >
                      <RouterLink
                        v-if="w.otuId"
                        :to="{ name: 'otus-id-overview', params: { id: w.otuId } }"
                        class="text-primary-color dark:text-secondary-color hover:underline"
                        ><span v-html="w.html"
                      /></RouterLink>
                      <span
                        v-else
                        v-html="w.html"
                      />{{ i < h.wasps.length - 1 ? ', ' : '' }}
                    </template>
                  </li>
                </ul>
              </div>
            </VCardContent>
          </VCard>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useHead } from '@unhead/vue'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import { loadAssociations } from '~/panels/_shared/associations.js'
import { FAMILY_ID, downloadCsv, today } from './wid.js'

useHead({ title: 'Browse by host - World Ichneumonidae Database (WID)' })

const loading = ref(true)
const records = ref([])
const active = ref('')
const q = ref('')

// search: host name, its family or order, or the ichneumonid
const filtered = computed(() => {
  const t = q.value.trim().toLowerCase()
  if (!t) return records.value
  return records.value.filter((r) =>
    [r.other.text, r.other.family, r.other.order, r.ours.text, r.relationship].some((v) => String(v || '').toLowerCase().includes(t))
  )
})

const COLORS = { Lepidoptera: '#d9822b', Coleoptera: '#3c7d4e', Hymenoptera: '#b8463a', Diptera: '#3f6fb5', Plants: '#6b8e23' }
const colorOf = (o) => COLORS[o] || '#8a8f98'

onMounted(async () => {
  try {
    const all = await loadAssociations({ otuId: null, taxon: { id: FAMILY_ID, rank_string: 'NomenclaturalRank::Iczn::FamilyGroup::Family' } })
    records.value = all.filter((r) => !r.comparison)
  } catch {
    records.value = []
  }
  loading.value = false
})

const orders = computed(() => {
  const by = new Map()
  for (const r of filtered.value) {
    const o = r.other.order || 'Other / not stated'
    const f = r.other.family || 'Family not stated'
    if (!by.has(o)) by.set(o, new Map())
    const fam = by.get(o)
    if (!fam.has(f)) fam.set(f, new Map())
    const hosts = fam.get(f)
    const hk = r.other.text || '—'
    if (!hosts.has(hk)) hosts.set(hk, { text: hk, html: r.other.html || hk, wasps: new Map() })
    const w = r.ours
    hosts.get(hk).wasps.set(w.text, { text: w.text, html: w.html, otuId: w.otuId })
  }
  return [...by.entries()]
    .map(([name, fam]) => {
      const families = [...fam.entries()]
        .map(([fname, hosts]) => ({
          name: fname,
          hosts: [...hosts.values()]
            .map((h) => ({ ...h, wasps: [...h.wasps.values()].sort((a, b) => a.text.localeCompare(b.text)) }))
            .sort((a, b) => a.text.localeCompare(b.text))
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
      const n = filtered.value.filter((r) => (r.other.order || 'Other / not stated') === name).length
      return { name, families, n }
    })
    .sort((a, b) => b.n - a.n)
})
const shownOrders = computed(() => {
  const list = active.value ? orders.value.filter((o) => o.name === active.value) : orders.value
  return list.length || !active.value ? list : orders.value // the chosen order has no match: show all matches
})

function downloadAll() {
  downloadCsv(
    `WID_host_associations_${today()}.csv`,
    ['ichneumonid', 'relationship', 'associate', 'associate_order', 'associate_family', 'references'],
    filtered.value.map((r) => [
      r.ours.text,
      r.relationship,
      r.other.text,
      r.other.order,
      r.other.family,
      r.citations.map((c) => c.plain || c.short).join(' | ')
    ])
  )
}
</script>

<style scoped>
.hs-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  font-size: 0.8rem;
  background: rgb(var(--color-base-foreground));
  box-shadow: 0 0 0 1px rgba(var(--color-base-border), 0.6);
}
.hs-on {
  box-shadow: 0 0 0 2px rgb(var(--color-primary));
  font-weight: 600;
}
.hs-dot {
  display: inline-block;
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 999px;
  flex: none;
}
</style>
