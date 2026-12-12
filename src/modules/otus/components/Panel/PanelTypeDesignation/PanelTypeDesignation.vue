<template>
  <VCard>
    <VCardHeader class="flex justify-between">
      <h2 class="text-md">Type</h2>
      <PanelDropdown panel-key="panel:type" />
    </VCardHeader>
    <VCardContent class="text-sm">
      <p v-if="typeDesignationLabel" v-html="typeDesignationLabel" />
      <p v-else class="text-gray-500">Not recorded yet.</p>
    </VCardContent>
  </VCard>
</template>

<script setup>
import { computed } from 'vue'
import { useOtuStore } from '@/modules/otus/store/store'
import PanelDropdown from '../PanelDropdown.vue'

const props = defineProps({
  taxonId: {
    type: [String, Number],
    required: true
  }
})

const store = useOtuStore()

const typeDesignation = computed(
  () => store.taxon?.type_taxon_name_relationship || {}
)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// "Ichneumon Linnaeus, 1758" → "<i>Ichneumon</i> Linnaeus, 1758" (genus and species group in italics)
function italicName(name) {
  const m = String(name).match(/^([A-Z][a-z-]+(?: \([A-Z][a-z-]+\))?(?: (?!(?:de|da|di|du|del|der|des|dos|la|le|van|von)\b)[a-z][a-z-]+)*)(.*)$/)
  return m ? `<i>${esc(m[1])}</i>${esc(m[2])}` : esc(name)
}

// Shown on the page of the higher taxon: "Type genus: Ichneumon Linnaeus, 1758"
const typeDesignationLabel = computed(() => {
  const t = typeDesignation.value
  const status = String(t.subject_status_tag || '').replace(/ of$/, '').trim()
  const subject = t.subject_object_tag || (t.subject_name ? italicName(t.subject_name) : '')
  if (!subject) return ''
  return status ? `${status.charAt(0).toUpperCase()}${status.slice(1)}: ${subject}` : subject
})
</script>
