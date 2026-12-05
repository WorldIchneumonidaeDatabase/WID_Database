<template>
  <VCard>
    <VSpinner
      v-if="store.catalog.isLoading"
      logo-class="w-8 h-8"
      legend=""
    />
    <VCardHeader class="flex justify-between">
      <h2 class="text-md">Names in the catalogue</h2>
      <PanelDropdown
        panel-key="taxonomy"
        :menu-options="menuOptions"
      />
    </VCardHeader>
    <VCardContent class="text-sm">
      <!-- One rank (e.g. a species): the names, by kind, and a bar -->
      <template v-if="rows.length === 1">
        <dl class="st-tiles">
          <div
            v-for="k in kinds"
            :key="k"
          >
            <dt><span :class="['st-dot', `is-${k}`]" />{{ k === 'valid' && rows[0].valid === 1 ? 'Valid name' : LABELS[k] }}</dt>
            <dd :class="`is-${k}`">{{ fmt(rows[0][k]) }}</dd>
          </div>
        </dl>
        <div
          class="st-bar mt-3"
          aria-hidden="true"
        >
          <span
            v-for="k in kinds"
            :key="k"
            :class="`is-${k}`"
            :style="{ width: pct(rows[0][k], rows[0].total) }"
          />
        </div>
      </template>

      <!-- Several ranks (genus, tribe, family…): one row per rank -->
      <table
        v-else-if="rows.length"
        class="st-table"
      >
        <caption class="sr-only">
          Names in the catalogue by rank: valid names, synonyms, and other combinations and spellings.
        </caption>
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th
              v-if="isAdvancedView"
              scope="col"
              class="st-num"
              title="OTUs linked to valid protonyms"
            >
              Taxa
            </th>
            <th
              v-for="k in kinds"
              :key="k"
              scope="col"
              class="st-num"
            >
              <span :class="['st-dot', `is-${k}`]" />{{ SHORT[k] }}
            </th>
            <th scope="col"><span class="sr-only">Share of each kind</span></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="r in rows"
            :key="r.rank"
          >
            <th
              scope="row"
              class="st-rank"
            >
              {{ r.rank }}
            </th>
            <td
              v-if="isAdvancedView"
              class="st-num"
            >
              {{ fmt(r.taxa) }}
            </td>
            <td
              v-for="k in kinds"
              :key="k"
              :class="['st-num', `is-${k}`]"
            >
              {{ fmt(r[k]) }}
            </td>
            <td class="st-barcol">
              <span
                class="st-bar"
                aria-hidden="true"
              >
                <span
                  v-for="k in kinds"
                  :key="k"
                  :class="`is-${k}`"
                  :style="{ width: pct(r[k], r.total) }"
                />
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <p
        v-if="rows.length"
        class="st-note mt-3"
      >
        Invalid names are the other names of a taxon, each with its own author and date (synonyms, homonyms,
        unavailable names). Combinations are the same names moved to other genera or spelt differently over time;
        they appear in the Nomenclature history.
      </p>
      <span v-else-if="!store.catalog.isLoading">No names counted.</span>
    </VCardContent>
  </VCard>
</template>

<script setup>
// Names counted in the catalogue under this taxon, per rank: valid names (extant and, when
// there are any, fossil), synonyms, and other combinations and spellings.
import { computed, ref } from 'vue'
import { useOtuStore } from '@/modules/otus/store/store'
import PanelDropdown from '../PanelDropdown.vue'
import { locale } from '@/i18n/index.js'

defineProps({
  otuId: { type: [Number, String], required: true },
  taxonId: { type: [Number, String], required: true },
  taxon: { type: Object, default: undefined },
  otu: { type: Object, default: undefined }
})

const store = useOtuStore()
const fmt = (n) => Number(n || 0).toLocaleString(locale.value || 'en')

const LABELS = { valid: 'Valid names', fossil: 'Valid fossil names', synonyms: 'Invalid names', other: 'Combinations' }
const SHORT = { valid: 'Valid', fossil: 'Fossil', synonyms: 'Invalid', other: 'Combinations' }

const rows = computed(() =>
  (Array.isArray(store.catalog.stats) ? store.catalog.stats : Object.values(store.catalog.stats || {}))
    .map(({ rank, taxa, names = {} }) => {
      const allValid = Number(names.valid) || 0
      const fossil = Number(names.valid_fossil) || 0
      const valid = names.valid_extant !== undefined ? Number(names.valid_extant) || 0 : allValid - fossil
      const invalid = Number(names.invalid) || 0
      // TaxonWorks counts every invalid name: synonyms (other names of the taxon, each with its
      // own author and date) and later combinations and spellings of the same names. "taxa" counts
      // valid names plus synonyms, so the difference splits the two.
      const synonyms = Math.min(invalid, Math.max(0, (Number(taxa) || 0) - allValid))
      const other = invalid - synonyms
      return { rank, taxa, valid, fossil, synonyms, other, total: allValid + invalid }
    })
    .filter((r) => r.total > 0)
)

const hasFossils = computed(() => rows.value.some((r) => r.fossil))
const kinds = computed(() => (hasFossils.value ? ['valid', 'fossil', 'synonyms', 'other'] : ['valid', 'synonyms', 'other']))
const pct = (n, total) => (total ? `${(n / total) * 100}%` : '0%')

const isAdvancedView = ref(false)
const menuOptions = computed(() => [
  {
    label: isAdvancedView.value ? 'Hide taxa' : 'Show taxa',
    action: () => (isAdvancedView.value = !isAdvancedView.value)
  }
])
</script>

<style scoped>
.st-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
  gap: 0.75rem;
}
.st-tiles > div {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.st-tiles dt {
  min-height: 2.6em;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.7;
  line-height: 1.3;
}
.st-tiles dd {
  margin: 0.25rem 0 0;
  font-size: 1.9rem;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.st-tiles dd.is-valid,
.st-table td.is-valid {
  color: rgb(var(--color-primary));
  font-weight: 700;
}
.st-table {
  width: 100%;
  border-collapse: collapse;
}
.st-table th,
.st-table td {
  padding: 0.4rem 0.5rem;
  text-align: left;
  border-bottom: 1px solid rgba(var(--color-base-muted), 0.9);
}
.st-table thead th {
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  opacity: 0.7;
}
.st-table tbody tr:last-child th,
.st-table tbody tr:last-child td {
  border-bottom: 0;
}
.st-rank {
  font-weight: 600;
  text-transform: capitalize;
  white-space: nowrap;
}
.st-num {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.st-barcol {
  width: 30%;
  min-width: 5rem;
}
.st-bar {
  display: flex;
  height: 0.5rem;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(var(--color-base-muted), 0.5);
}
.st-bar span {
  display: block;
  height: 100%;
}
.st-dot {
  display: inline-block;
  width: 0.5rem;
  height: 0.5rem;
  margin-right: 0.3rem;
  border-radius: 999px;
  vertical-align: 1px;
}
.is-valid.st-dot,
.st-bar span.is-valid {
  background: rgb(var(--color-primary));
}
.is-fossil.st-dot,
.st-bar span.is-fossil {
  background: rgb(130, 70, 180);
}
.is-synonyms.st-dot,
.st-bar span.is-synonyms {
  background: rgb(var(--color-secondary));
}
.is-other.st-dot,
.st-bar span.is-other {
  background: rgba(var(--color-base-muted), 1);
}
.st-note {
  font-size: 0.75rem;
  opacity: 0.7;
  line-height: 1.45;
}
</style>
