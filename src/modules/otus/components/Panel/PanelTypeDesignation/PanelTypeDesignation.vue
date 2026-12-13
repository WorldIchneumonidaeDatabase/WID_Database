<template>
  <VCard>
    <VCardHeader class="flex justify-between">
      <h2 class="text-md">{{ heading }}</h2>
      <PanelDropdown panel-key="panel:type" />
    </VCardHeader>
    <VCardContent class="text-sm">
      <dl
        v-if="info"
        class="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2.5"
      >
        <dt class="text-gray-500 dark:text-gray-400">Name</dt>
        <dd class="[&_i]:italic">
          <RouterLink
            v-if="info.nameOtuId"
            :to="{ name: 'otus-id-overview', params: { id: info.nameOtuId } }"
            class="font-semibold text-primary-color hover:underline"
            ><span v-html="info.original"
          /></RouterLink>
          <span
            v-else
            class="font-semibold"
            v-html="info.original"
          />
        </dd>

        <template v-if="info.method || info.citation">
          <dt class="text-gray-500 dark:text-gray-400">Fixed by</dt>
          <dd>
            <span v-if="info.method">{{ info.method.replace(/^by /, '') }}</span>
            <span
              v-if="info.citation"
              class="block text-xs text-gray-500 dark:text-gray-400"
              >{{ info.citation }}</span
            >
          </dd>
        </template>

        <template v-if="info.current">
          <dt class="text-gray-500 dark:text-gray-400">Valid name</dt>
          <dd class="[&_i]:italic">
            <RouterLink
              v-if="info.validOtuId"
              :to="{ name: 'otus-id-overview', params: { id: info.validOtuId } }"
              class="text-primary-color hover:underline"
              ><span v-html="info.current" /> →</RouterLink
            >
            <span
              v-else
              v-html="info.current"
            />
          </dd>
        </template>
      </dl>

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
