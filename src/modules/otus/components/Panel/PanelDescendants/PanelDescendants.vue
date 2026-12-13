<template>
  <VCard>
    <ClientOnly>
      <VSpinner
        v-if="isLoading"
        logo-class="w-8 h-8"
        legend=""
      />
    </ClientOnly>
    <VCardHeader class="flex justify-between">
      <h2 class="text-md flex items-baseline gap-2">
        <span>Descendants and synonyms</span>
        <span
          v-if="counts.desc"
          class="ds-count"
          
          ><b class="mr-1">{{ counts.desc }}</b><span>{{ counts.desc === 1 ? 'taxon' : 'taxa' }}</span></span
        >
        <span
          v-if="counts.syn"
          class="ds-count ds-count--syn"
          ><b class="mr-1">{{ counts.syn }}</b><span>{{ counts.syn === 1 ? 'synonym' : 'synonyms' }}</span></span
        >
        <span
          v-if="counts.invalid"
          class="ds-count ds-count--invalid"
          ><b class="mr-1">{{ counts.invalid }}</b><span>invalid or unavailable</span></span
        >
        <span
          v-if="nameOnly.length"
          class="ds-count ds-count--nameonly"
          title="Valid names in WID without a taxon page yet"
          ><b class="mr-1">{{ nameOnly.length }}</b><span>not yet curated</span></span
        >
      </h2>
      <PanelDropdown panel-key="panel:descendants" />
    </VCardHeader>
    <VCardContent class="text-sm">
      <ul class="tree ml-2">
        <AnimationOpacity>
          <DescendantsTree
            v-if="hasRecords"
            :taxonomy="taxonomy"
          />
        </AnimationOpacity>
      </ul>
      <!-- Valid names without an OTU (e.g. imported from a checklist): listed apart, no link -->
      <div
        v-if="nameOnly.length"
        class="ds-nameonly"
      >
        <p class="ds-nameonly-title">Names not yet curated ({{ nameOnly.length }})</p>
        <p class="ds-nameonly-note">
          These names are in WID but have not been checked by a curator yet, so they have no page.
        </p>
        <ul class="ds-nameonly-list">
          <li
            v-for="n in shownNameOnly"
            :key="n.id"
          >
            <span v-html="n.cached_html || n.cached" />
            <span
              v-if="n.cached_author_year"
              class="ds-nameonly-author"
            >
              {{ n.cached_author_year }}</span
            >
            <span class="ds-badge-nameonly">name only</span>
          </li>
        </ul>
        <button
          v-if="nameOnly.length > NAME_ONLY_SHOWN && !showAllNameOnly"
          type="button"
          class="ds-nameonly-more"
          @click="showAllNameOnly = true"
        >
          Show all {{ nameOnly.length }}
        </button>
      </div>
      <span v-if="!hasRecords && !isLoading && !nameOnly.length">No records found.</span>
    </VCardContent>
  </VCard>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useOtuPageRequest } from '@/modules/otus/helpers/useOtuPageRequest'
import { useOtuStore } from '@/modules/otus/store/store'
import { makeAPIRequest } from '@/utils/request'
import DescendantsTree from './DescendantsTree.vue'
import TaxonWorks from '../../../services/TaxonWorks'
import PanelDropdown from '../PanelDropdown.vue'

const props = defineProps({
  otuId: {
    type: [String, Number],
    required: true
  }
})

const taxonomy = ref(null)
const isLoading = ref(false)

// Valid child names with no OTU: in WID, but not curated yet
const store = useOtuStore()
const NAME_ONLY_SHOWN = 30
const nameOnly = ref([])
const showAllNameOnly = ref(false)
const shownNameOnly = computed(() =>
  showAllNameOnly.value ? nameOnly.value : nameOnly.value.slice(0, NAME_ONLY_SHOWN)
)

watch(
  () => store.taxon?.id,
  async (id) => {
    nameOnly.value = []
    showAllNameOnly.value = false
    if (!id) return
    try {
      const { data } = await makeAPIRequest.get('/taxon_names.json', {
        params: { parent_id: [id], validity: true, otus: false, per: 2000 }
      })
      if (store.taxon?.id === id) {
        nameOnly.value = (data || []).sort((a, b) => String(a.cached).localeCompare(String(b.cached)))
      }
    } catch {
      /* leave empty */
    }
  },
  { immediate: true }
)

const counts = computed(() => ({
  // valid descendants only; invalid names that are not synonyms are counted apart
  desc: (taxonomy.value?.descendants || []).filter((d) => d.is_valid !== false).length,
  invalid: (taxonomy.value?.descendants || []).filter((d) => d.is_valid === false).length,
  syn: taxonomy.value?.nomenclatural_synonyms?.length || 0
}))

const hasRecords = computed(
  () =>
    taxonomy.value &&
    (taxonomy.value.nomenclatural_synonyms.length ||
      taxonomy.value.descendants.length)
)

watch(
  () => props.otuId,
  async () => {
    if (!props.otuId) {
      return
    }

    isLoading.value = true
    useOtuPageRequest('panel:descendants', () =>
      TaxonWorks.getTaxonomy(props.otuId, {
        params: { max_descendants_depth: 1 }
      })
    )
      .then(({ data }) => {
        taxonomy.value = data
      })
      .catch(() => {})
      .finally(() => (isLoading.value = false))
  },
  { immediate: true }
)
</script>

<style scoped>
.ds-count {
  padding: 0 0.45rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 600;
  background: rgba(var(--color-base-muted), 0.8);
}
.ds-count--invalid {
  background: rgba(220, 38, 38, 0.12);
  color: rgb(185, 28, 28);
}
.ds-count--nameonly {
  background: rgba(245, 158, 11, 0.15);
  color: rgb(146, 64, 14);
}
.ds-nameonly {
  margin-top: 0.75rem;
  padding-top: 0.5rem;
  border-top: 1px solid rgba(var(--color-base-border), 0.5);
}
.ds-nameonly-title {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}
.ds-nameonly-note {
  font-size: 0.75rem;
  opacity: 0.6;
  margin: 0.15rem 0 0.4rem;
}
.ds-nameonly-list li {
  padding: 0.1rem 0;
}
.ds-nameonly-list :deep(i) {
  font-style: italic;
}
.ds-nameonly-author {
  margin-left: 0.3rem;
  opacity: 0.75;
}
.ds-badge-nameonly {
  margin-left: 0.4rem;
  padding: 0 0.4rem;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 600;
  background: rgba(245, 158, 11, 0.15);
  color: rgb(146, 64, 14);
}
.ds-nameonly-more {
  margin-top: 0.3rem;
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: underline;
}
.ds-count--syn {
  background: rgba(var(--color-secondary), 0.2);
}
.otu-synonyms {
  list-style: none;
  border-left: 1px solid rgb(100, 100, 100);
  padding-left: 8px;
  padding-bottom: 8px;
}
</style>
