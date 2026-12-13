<template>
  <VCard>
    <VCardHeader class="flex justify-between">
      <h2 class="text-md">{{ heading }}</h2>
      <PanelDropdown panel-key="panel:type" />
    </VCardHeader>
    <VCardContent class="text-sm">
      <template v-if="info">
        <p class="text-base leading-snug [&_i]:italic">
          <RouterLink
            v-if="info.otuId"
            :to="{ name: 'otus-id-overview', params: { id: info.otuId } }"
            class="font-semibold text-primary-color hover:underline"
            :title="`Open the page of the ${heading.toLowerCase()}`"
            ><span v-html="info.original" /> →</RouterLink
          >
          <span
            v-else
            class="font-semibold"
            v-html="info.original"
          />
        </p>

        <p
          v-if="info.method || info.citation"
          class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1"
        >
          <span
            v-if="info.method"
            class="rounded-full bg-primary-color/10 px-2.5 py-0.5 text-xs font-medium text-primary-color"
            >{{ info.method }}</span
          >
          <span
            v-if="info.citation"
            class="text-xs text-gray-500 dark:text-gray-400"
            title="Where the type was fixed"
            >{{ info.citation }}</span
          >
        </p>

        <p
          v-if="info.current"
          class="mt-2 text-gray-600 dark:text-gray-300 [&_i]:italic"
        >
          Now: <span v-html="info.current" />
        </p>
      </template>

      <p
        v-else-if="loading"
        class="text-gray-400"
      >
        Loading…
      </p>
      <p
        v-else
        class="text-gray-500"
      >
        {{ heading }} not yet entered in WID.
      </p>
    </VCardContent>
  </VCard>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useOtuStore } from '@/modules/otus/store/store'
import { loadTypeSpecies } from '@/modules/otus/helpers/typeSpecies'
import PanelDropdown from '../PanelDropdown.vue'

defineProps({
  taxonId: {
    type: [String, Number],
    required: true
  }
})

const store = useOtuStore()
const info = ref(null)
const loading = ref(false)

// Genus-group pages show "Type species", family-group pages "Type genus"
const heading = computed(() =>
  /FamilyGroup/.test(store.taxon?.rank_string || '') ? 'Type genus' : 'Type species'
)

watch(
  () => store.taxon?.type_taxon_name_relationship,
  async (rel) => {
    info.value = null
    if (!rel?.subject_taxon_name_id) return
    loading.value = true
    const id = store.taxon?.id
    try {
      const data = await loadTypeSpecies(rel)
      if (store.taxon?.id === id) info.value = data
    } catch {
      info.value = null
    } finally {
      loading.value = false
    }
  },
  { immediate: true }
)
</script>
