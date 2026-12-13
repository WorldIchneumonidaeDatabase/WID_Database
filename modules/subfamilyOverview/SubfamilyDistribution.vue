<template>
  <!-- Where a subfamily occurs: by biogeographic realm or by country, from WID's
       distribution records (asserted distributions), read live from TaxonWorks -->
  <VCard>
    <VCardHeader class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-md">Where they occur</h2>
      <div
        class="inline-flex rounded-lg bg-base-muted/50 p-0.5 text-xs font-semibold"
        role="group"
        aria-label="Map by"
      >
        <button
          v-for="v in VIEWS"
          :key="v.value"
          type="button"
          class="rounded-md px-3 py-1.5 transition-colors"
          :class="view === v.value ? 'bg-base-foreground shadow text-base-content' : 'text-base-content/60 hover:text-base-content'"
          :aria-pressed="view === v.value"
          @click="view = v.value"
        >
          {{ v.label }}
        </button>
      </div>
    </VCardHeader>
    <VCardContent class="text-sm">
      <div class="relative">
        <div
          ref="mapEl"
          class="sfd-map"
          role="img"
          :aria-label="ariaLabel"
        />
        <div
          v-if="loading"
          class="absolute inset-0 flex items-center justify-center bg-base-foreground/60 text-base-content/70"
        >
          Reading distribution records…
        </div>
      </div>

      <!-- Legend -->
      <div
        v-if="!loading && maxCount"
        class="mt-2 flex items-center gap-2 text-xs text-base-content/60"
      >
        <span>Species recorded:</span>
        <span>1</span>
        <span
          class="sfd-ramp"
          aria-hidden="true"
        />
        <span>{{ fmt(maxCount) }}</span>
        <span class="ml-3 inline-flex items-center gap-1"><span class="sfd-none" /> none recorded</span>
      </div>

      <!-- What was clicked: the species recorded there -->
      <div
        v-if="selected"
        class="sfd-picked mt-3 rounded-lg p-3"
      >
        <div class="flex items-baseline justify-between gap-3">
          <p class="font-semibold">
            {{ selected.label }}:
            <span class="tabular-nums">{{ fmt(selectedSpecies.length) }}</span>
            {{ selectedSpecies.length === 1 ? 'species' : 'species' }} recorded
          </p>
          <button
            type="button"
            class="text-xs font-semibold text-base-content/60 hover:text-base-content"
            @click="select(null)"
          >
            Clear ✕
          </button>
        </div>
        <!-- what to do with it: open the country checklist, download these species -->
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <template v-if="selected.type === 'country'">
            <RouterLink
              v-if="!isEmbargoed(selected.label)"
              :to="{ path: '/checklist', query: { country: selected.label } }"
              class="sfd-btn sfd-btn--main"
            >
              Open the {{ selected.label }} checklist (all subfamilies) →
            </RouterLink>
            <span
              v-else
              class="text-xs text-base-content/60"
              >The {{ selected.label }} checklist is being prepared for publication.</span
            >
          </template>
          <button
            type="button"
            class="sfd-btn"
            @click="downloadSelected"
          >
            Download these {{ fmt(selectedSpecies.length) }} species (CSV)
          </button>
        </div>
        <p
          v-if="selected.type === 'realm' && selectedCountries.length"
          class="mt-1 text-xs text-base-content/70"
        >
          In:
          <template
            v-for="(c, i) in selectedCountries"
            :key="c.iso"
            ><button
              type="button"
              class="hover:underline"
              @click="pickCountry(c.iso)"
            >
              {{ c.name }} ({{ c.count }})</button
            >{{ i < selectedCountries.length - 1 ? ', ' : '' }}</template
          >
        </p>
        <ul class="sfd-species mt-2">
          <li
            v-for="sp in shownSpecies"
            :key="sp.id"
          >
            <RouterLink
              :to="{ name: 'otus-id-overview', params: { id: sp.id } }"
              class="hover:underline"
              ><span v-html="sp.html"
            /></RouterLink>
          </li>
        </ul>
        <button
          v-if="selectedSpecies.length > shownSpecies.length"
          type="button"
          class="mt-1 text-xs font-semibold text-primary-color dark:text-secondary-color hover:underline"
          @click="showAll = true"
        >
          Show all {{ fmt(selectedSpecies.length) }}
        </button>
      </div>

      <!-- The same numbers as a list -->
      <div
        v-if="!loading"
        class="mt-4 grid gap-6 sm:grid-cols-2"
      >
        <div>
          <h3 class="sfd-h">By realm</h3>
          <ul v-if="realmList.length">
            <li
              v-for="r in realmList"
              :key="r.name"
            >
              <button
                type="button"
                class="sfd-row w-full"
                :class="selected?.type === 'realm' && selected.key === r.name && 'sfd-on'"
                @click="pickRealm(r.name)"
              >
                <span>{{ r.name }}</span><span class="tabular-nums font-semibold">{{ fmt(r.count) }}</span>
              </button>
            </li>
          </ul>
          <p
            v-else
            class="text-base-content/60"
          >
            No distribution records in WID yet.
          </p>
        </div>
        <div v-if="countryList.length">
          <h3 class="sfd-h">Countries with most species</h3>
          <ul>
            <li
              v-for="c in countryList.slice(0, 8)"
              :key="c.iso"
            >
              <button
                type="button"
                class="sfd-row w-full"
                :class="selected?.type === 'country' && selected.key === c.iso && 'sfd-on'"
                @click="pickCountry(c.iso)"
              >
                <span>{{ c.name }}</span><span class="tabular-nums font-semibold">{{ fmt(c.count) }}</span>
              </button>
            </li>
          </ul>
          <p
            v-if="countryList.length > 8"
            class="mt-1 text-xs text-base-content/55"
          >
            and {{ countryList.length - 8 }} more countries — switch to “Countries” and click the map.
          </p>
        </div>
      </div>

      <p
        v-if="!loading && !selected && maxCount"
        class="mt-2 text-xs text-base-content/55"
      >
        Click a {{ view === 'realms' ? 'realm' : 'country' }} on the map, or a line below, to see its species.
      </p>
      <p
        v-if="!loading"
        class="mt-3 text-xs text-base-content/55"
      >
        Species with distribution records in WID ({{ fmt(speciesWithRecords) }} of the {{ rankLabel }} so far). Realms follow
        country borders, so large countries that span two realms (e.g. China, Mexico) are counted in one.
        <template v-if="unplaced"> {{ fmt(unplaced) }} {{ unplaced === 1 ? 'record' : 'records' }} could not be placed on the map.</template>
      </p>
    </VCardContent>
  </VCard>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { makeAPIRequest } from '@/utils/request'
import LOOKUP from './regionLookup.json'

const props = defineProps({
  taxonNameId: { type: [Number, String], required: true },
  name: { type: String, default: '' },
  rankLabel: { type: String, default: 'subfamily' }
})

const VIEWS = [
  { value: 'realms', label: 'Realms' },
  { value: 'countries', label: 'Countries' }
]
const REALMS = ['Palaearctic', 'Nearctic', 'Neotropical', 'Afrotropical', 'Oriental', 'Australasian', 'Oceanian']
// Where each realm's number is written on the map
const LABEL_AT = {
  Palaearctic: [52, 65],
  Nearctic: [48, -100],
  Neotropical: [-12, -58],
  Afrotropical: [2, 22],
  Oriental: [18, 98],
  Australasian: [-25, 134],
  Oceanian: [-17, 178]
}

const view = ref('realms')
const loading = ref(true)
const realmSets = shallowRef({})
const countrySets = shallowRef({})
const unplaced = ref(0)
const otuInfo = shallowRef(new Map())
const realmCountrySets = shallowRef({}) // realm → country → species
const selected = ref(null) // { type: 'realm' | 'country', key, label }
const showAll = ref(false)
const speciesWithRecords = ref(0)
const mapEl = ref(null)

const fmt = (n) => Number(n || 0).toLocaleString('en-US')

// ── Place a TaxonWorks geographic area: country (ISO) and realm ──
function placeOf(shape, level0) {
  if (!shape) return {}
  const tdwg = String(shape.tdwgID || '')
  const l3 = tdwg.match(/^\d{2}([A-Z]{3})/)?.[1]
  let iso =
    shape.iso_3166_a2 ||
    (l3 && LOOKUP.tdwg3[l3]) ||
    (shape.level0_id && (level0.get(shape.level0_id) || LOOKUP.level0[shape.level0_id])) ||
    LOOKUP.names[String(shape.name || '').toLowerCase()] ||
    null
  let realm = (l3 && LOOKUP.tdwg3Realm[l3]) || (iso && LOOKUP.realmOf[iso]) || null
  if (!realm && /^\d{2}$/.test(tdwg)) realm = LOOKUP.tdwg2Realm[tdwg] || null
  if (!realm && /^\d$/.test(tdwg)) realm = LOOKUP.tdwg1Realm[tdwg] || null
  // continents and regions are not countries
  if (/^\d{1,2}$/.test(tdwg)) iso = null
  return { iso, realm }
}

async function getAll(url, params) {
  const out = []
  for (let page = 1; ; page++) {
    const { data, headers } = await makeAPIRequest.get(url, { params: { ...params, per: 2000, page } })
    out.push(...data)
    const total = Number(headers['pagination-total']) || 0
    if (!data.length || out.length >= total) break
  }
  return out
}

async function loadData(id) {
  loading.value = true
  try {
    const ads = await getAll('/asserted_distributions.json', {
      taxon_name_id: [id],
      descendants: true,
      embed: ['shape'],
      extend: ['shape']
    })
    // country areas seen in the records tell us the country of their states and provinces
    const level0 = new Map()
    for (const a of ads) {
      const s = a.asserted_distribution_shape
      if (s && s.id === s.level0_id) {
        const iso = placeOf({ ...s, level0_id: null }, level0).iso
        if (iso) level0.set(s.id, iso)
      }
    }
    const realms = {}
    const countries = {}
    const species = new Set()
    const info = new Map()
    const byRealm = {}
    let miss = 0
    for (const a of ads) {
      if (a.is_absent) continue
      const otu = a.asserted_distribution_object_id
      species.add(otu)
      if (!info.has(otu)) {
        const o = a.asserted_distribution_object || {}
        const html = String(o.object_tag || o.name || `OTU ${otu}`).replace(/<span class="otu_tag[^>]*>|<\/span>/g, '')
        info.set(otu, { id: otu, html, sort: html.replace(/<[^>]*>/g, '') })
      }
      const { iso, realm } = placeOf(a.asserted_distribution_shape, level0)
      if (!iso && !realm) {
        miss++
        continue
      }
      if (realm) (realms[realm] ||= new Set()).add(otu)
      if (realm && iso) ((byRealm[realm] ||= {})[iso] ||= new Set()).add(otu)
      if (iso) (countries[iso] ||= new Set()).add(otu)
    }
    realmSets.value = realms
    countrySets.value = countries
    unplaced.value = miss
    otuInfo.value = info
    realmCountrySets.value = byRealm
    selected.value = null
    speciesWithRecords.value = species.size
  } catch {
    realmSets.value = {}
    countrySets.value = {}
  }
  loading.value = false
}

const realmList = computed(() =>
  REALMS.map((name) => ({ name, count: realmSets.value[name]?.size || 0 }))
    .filter((r) => r.count)
    .sort((a, b) => b.count - a.count)
)
const countryList = computed(() =>
  Object.entries(countrySets.value)
    .map(([iso, set]) => ({ iso, name: LOOKUP.countryName[iso] || iso, count: set.size }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
)
// ── Selection: a realm or a country, from the map or the lists ──
function select(sel) {
  selected.value = sel
  showAll.value = false
  restyle()
}
function pickRealm(name) {
  if (view.value !== 'realms') view.value = 'realms'
  select(selected.value?.type === 'realm' && selected.value.key === name ? null : { type: 'realm', key: name, label: name })
}
function pickCountry(iso) {
  if (view.value !== 'countries') view.value = 'countries'
  const label = LOOKUP.countryName[iso] || iso
  select(selected.value?.type === 'country' && selected.value.key === iso ? null : { type: 'country', key: iso, label })
}
// The species of the selected realm or country as a CSV file
function downloadSelected() {
  const sel = selected.value
  if (!sel) return
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [[props.rankLabel, sel.type, 'species', 'wid_page'].map(q).join(',')]
  for (const sp of selectedSpecies.value) {
    lines.push([props.name, sel.label, sp.sort, `${location.origin}/otus/${sp.id}/overview`].map(q).join(','))
  }
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `WID_${props.name}_${sel.label.replace(/[^A-Za-z0-9]+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Countries whose checklist is under embargo (config/checklist.yml)
const TODAY = new Date().toISOString().slice(0, 10)
const EMBARGO = (__APP_ENV__.checklist?.embargo || []).filter(
  (e) => e?.country && (!e.until || TODAY < String(e.until).slice(0, 10))
)
const isEmbargoed = (name) => EMBARGO.some((e) => e.country.trim().toLowerCase() === String(name).trim().toLowerCase())

const selectedSpecies = computed(() => {
  const sel = selected.value
  if (!sel) return []
  const set = (sel.type === 'realm' ? realmSets.value[sel.key] : countrySets.value[sel.key]) || new Set()
  return [...set].map((id) => otuInfo.value.get(id) || { id, html: `OTU ${id}`, sort: '' }).sort((a, b) => a.sort.localeCompare(b.sort))
})
const shownSpecies = computed(() => (showAll.value ? selectedSpecies.value : selectedSpecies.value.slice(0, 30)))
// the countries of the selected realm, with their numbers
const selectedCountries = computed(() => {
  const sel = selected.value
  if (sel?.type !== 'realm') return []
  return Object.entries(realmCountrySets.value[sel.key] || {})
    .map(([iso, set]) => ({ iso, name: LOOKUP.countryName[iso] || iso, count: set.size }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
})

const maxCount = computed(() =>
  view.value === 'realms' ? Math.max(0, ...realmList.value.map((r) => r.count)) : Math.max(0, ...countryList.value.map((c) => c.count))
)
const ariaLabel = computed(() =>
  view.value === 'realms'
    ? `Species of ${props.name} recorded per biogeographic realm: ` + realmList.value.map((r) => `${r.name} ${r.count}`).join(', ')
    : `Species of ${props.name} recorded per country: ` + countryList.value.map((c) => `${c.name} ${c.count}`).join(', ')
)

// ── Map (Leaflet, no background tiles: just the shaded areas) ──
// One blue, light → dark; areas with no record stay neutral grey
const RAMP = ['#dbe8f7', '#b3cdee', '#7fa9de', '#4f84c9', '#2a62b7', '#183f80']
function shade(n, max) {
  if (!n) return null
  const t = max <= 1 ? 1 : Math.log(n) / Math.log(max)
  return RAMP[Math.min(RAMP.length - 1, Math.round(t * (RAMP.length - 1)))]
}

let L = null
let map = null
let layer = null
let labels = null
let geo = null

// One world file (countries, each with its realm); realms are drawn as countries of one colour
async function loadGeo() {
  if (geo) return geo
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
  geo = await fetch(`${base}data/geo/world-countries.json`).then((r) => r.json())
  return geo
}

// Dim everything but the selected realm or country
function restyle() {
  if (!layer) return
  const sel = selected.value
  layer.eachLayer((l) => {
    const p = l.feature.properties
    const on = !sel || (sel.type === 'realm' ? p.realm === sel.key : p.iso2 === sel.key)
    l.setStyle({
      fillOpacity: on ? 1 : 0.25,
      weight: view.value === 'realms' ? 0.8 : sel && on ? 2 : 0.6,
      color: view.value === 'realms' ? l.options.fillColor : sel && on ? '#0f1b33' : l.options.color
    })
  })
}

async function draw() {
  if (!map || !L) return
  const data = await loadGeo()
  if (layer) layer.remove()
  if (labels) labels.remove()
  const max = maxCount.value
  const css = getComputedStyle(document.documentElement)
  const none = `rgba(${css.getPropertyValue('--color-base-muted').trim() || '226,232,240'}, 0.9)`
  const border = `rgba(${css.getPropertyValue('--color-base-foreground').trim() || '255,255,255'}, 1)`

  if (view.value === 'realms') {
    layer = L.geoJSON(data, {
      style: (f) => {
        const n = realmSets.value[f.properties.realm]?.size || 0
        const fill = shade(n, max) || none
        // borders in the fill colour, so each realm reads as one area
        return { fillColor: fill, fillOpacity: 1, color: fill, weight: 0.8 }
      },
      onEachFeature: (f, l) => {
        const n = realmSets.value[f.properties.realm]?.size || 0
        l.bindTooltip(`${f.properties.realm}: ${n ? fmt(n) + ' species — click to list them' : 'none recorded'}`, { sticky: true })
        if (n) l.on('click', () => pickRealm(f.properties.realm))
      }
    }).addTo(map)
    labels = L.layerGroup(
      REALMS.filter((r) => realmSets.value[r]?.size).map((r) =>
        L.marker(LABEL_AT[r], {
          interactive: false,
          icon: L.divIcon({
            className: 'sfd-label',
            html: `<span>${fmt(realmSets.value[r].size)}</span><small>${r}</small>`,
            iconSize: [90, 34],
            iconAnchor: [45, 17]
          })
        })
      )
    ).addTo(map)
  } else {
    layer = L.geoJSON(data, {
      style: (f) => {
        const n = countrySets.value[f.properties.iso2]?.size || 0
        return { fillColor: shade(n, max) || none, fillOpacity: 1, color: border, weight: 0.6 }
      },
      onEachFeature: (f, l) => {
        const n = countrySets.value[f.properties.iso2]?.size || 0
        const name = LOOKUP.countryName[f.properties.iso2] || f.properties.name
        l.bindTooltip(`${name}: ${n ? fmt(n) + ' species — click to list them' : 'none recorded'}`, { sticky: true })
        if (n) l.on('click', () => pickCountry(f.properties.iso2))
        l.on('mouseover', () => l.setStyle({ weight: 2 }))
        l.on('mouseout', () => restyle())
      }
    }).addTo(map)
  }
  restyle()
}

// The card's content can appear a moment after this component mounts: start when the map box exists
let started = false
async function start(el) {
  if (started || !el) return
  started = true
  L = (await import('leaflet')).default
  map = L.map(el, {
    zoomControl: true,
    attributionControl: false,
    scrollWheelZoom: false,
    minZoom: 1,
    maxZoom: 5,
    zoomSnap: 0.25,
    maxBounds: [
      [-75, -200],
      [88, 200]
    ]
  }).fitBounds([
    [-50, -165],
    [75, 180]
  ])
  await loadData(props.taxonNameId)
  draw()
}
onMounted(() => start(mapEl.value))
watch(mapEl, (el) => start(el))

watch(view, () => {
  // a selection belongs to its own view
  if (selected.value && (selected.value.type === 'realm') !== (view.value === 'realms')) selected.value = null
  draw()
})
watch(
  () => props.taxonNameId,
  async (id) => {
    await loadData(id)
    draw()
  }
)
onBeforeUnmount(() => map && map.remove())
</script>

<style scoped>
.sfd-map {
  height: 22rem;
  border-radius: 0.5rem;
  background: rgba(var(--color-base-background), 1);
  z-index: 0;
}
.sfd-h {
  margin-bottom: 0.35rem;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(var(--color-base-content), 0.55);
}
.sfd-row {
  cursor: pointer;
  text-align: left;
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.15rem 0;
  border-bottom: 1px solid rgba(var(--color-base-border), 0.3);
}
.sfd-row:hover,
.sfd-on {
  color: rgb(var(--color-primary));
}
.sfd-on {
  font-weight: 600;
}
.sfd-btn {
  display: inline-flex;
  align-items: center;
  border-radius: 0.5rem;
  padding: 0.35rem 0.75rem;
  font-size: 0.78rem;
  font-weight: 600;
  background: rgb(var(--color-base-foreground));
  box-shadow: inset 0 0 0 1px rgba(var(--color-base-border), 0.8);
}
.sfd-btn:hover {
  box-shadow: inset 0 0 0 1px rgb(var(--color-primary));
}
.sfd-btn--main {
  background: rgb(var(--color-primary));
  color: #fff !important;
  box-shadow: none;
}
.sfd-btn--main:hover {
  opacity: 0.9;
  box-shadow: none;
}
.sfd-picked {
  background: rgba(var(--color-primary), 0.06);
  box-shadow: inset 3px 0 0 rgb(var(--color-primary));
}
.sfd-species {
  columns: 2 12rem;
  column-gap: 1rem;
  font-size: 0.8rem;
}
.sfd-species li {
  break-inside: avoid;
  padding: 0.05rem 0;
}
.sfd-species :deep(i) {
  font-style: italic;
}
:deep(.leaflet-interactive) {
  cursor: pointer;
}
:deep(.leaflet-interactive:focus) {
  outline: none;
}
.sfd-ramp {
  display: inline-block;
  width: 7rem;
  height: 0.55rem;
  border-radius: 999px;
  background: linear-gradient(90deg, #dbe8f7, #b3cdee, #7fa9de, #4f84c9, #2a62b7, #183f80);
}
.sfd-none {
  display: inline-block;
  width: 0.8rem;
  height: 0.55rem;
  border-radius: 2px;
  background: rgba(var(--color-base-muted), 0.9);
}
:deep(.sfd-label) {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  pointer-events: none;
  line-height: 1.05;
  color: #0f1b33;
  text-shadow:
    0 0 3px #fff,
    0 0 3px #fff,
    0 0 3px #fff;
}
:deep(.sfd-label span) {
  font-size: 1.05rem;
  font-weight: 800;
}
:deep(.sfd-label small) {
  font-size: 0.62rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
</style>
