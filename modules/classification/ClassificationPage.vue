<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Browse"
      title="Classification of Ichneumonidae"
      subtitle="All valid subfamilies, tribes, genera and species in WID. Open a group to see what it contains; the numbers show how many species are checked and how many are not yet."
    >
      <div class="flex flex-wrap items-end gap-3">
        <label class="relative flex flex-col gap-1 text-sm text-white/80">
          Find a taxon
          <input
            v-model="term"
            type="search"
            placeholder="e.g. Ophion, Pimplinae, Enicospilus purgatus"
            class="w-80 max-w-full rounded-lg px-3 py-2 text-base text-base-content bg-base-foreground"
            autocomplete="off"
            @keydown.enter.prevent="results[0] && pick(results[0])"
          />
          <ul
            v-if="results.length"
            class="absolute top-full left-0 z-30 mt-1 w-[26rem] max-w-[90vw] overflow-hidden rounded-lg bg-base-foreground text-base-content shadow-xl ring-1 ring-base-border/50"
          >
            <li
              v-for="r in results"
              :key="r.id"
            >
              <button
                type="button"
                class="block w-full px-3 py-2 text-left text-sm hover:bg-base-muted/40 [&_i]:italic"
                @click="pick(r)"
                v-html="r.label_html || r.label"
              />
            </li>
          </ul>
        </label>
        <button
          type="button"
          class="rounded-lg px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
          :disabled="downloading"
          @click="download"
        >
          {{ downloading ? 'Preparing…' : 'Download all genera (CSV)' }}
        </button>
      </div>
    </PageHeader>

    <section class="container mx-auto px-4 py-8 box-border">
      <div class="rounded-2xl bg-base-foreground p-4 sm:p-6 ring-1 ring-base-border/40">
        <ClassificationTree
          ref="tree"
          :focus-id="focusId"
        />
      </div>
      <p class="mt-4 text-xs text-base-content/55">
        Valid names only; synonyms are on each taxon page. “Not yet checked”: names imported from published
        checklists that WID has not reviewed yet. Subfamilies open their overview, genera and species their taxon page.
      </p>
    </section>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { makeAPIRequest } from '@/utils/request'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import ClassificationTree from './ClassificationTree.vue'
import { useClassification } from './useClassification.js'

useHead({ title: 'Classification - World Ichneumonidae Database (WID)' })

const route = useRoute()
const router = useRouter()
const focusId = ref(Number(route.query.focus) || 0)
watch(
  () => route.query.focus,
  (f) => (focusId.value = Number(f) || 0)
)

// search: TaxonWorks autocomplete, valid names first
const term = ref('')
const results = ref([])
let timer = null
watch(term, (t) => {
  clearTimeout(timer)
  if (!t || t.trim().length < 3) {
    results.value = []
    return
  }
  timer = setTimeout(async () => {
    try {
      const { data } = await makeAPIRequest.get('/taxon_names/autocomplete', { params: { term: t.trim() } })
      results.value = (data || []).slice(0, 10)
    } catch {
      results.value = []
    }
  }, 250)
})
function pick(r) {
  results.value = []
  term.value = String(r.label || '').replace(/<[^>]*>/g, '')
  router.replace({ query: { focus: r.id } })
}

// download: every valid genus with its tribe and subfamily
const { allGenera } = useClassification()
const downloading = ref(false)
async function download() {
  downloading.value = true
  try {
    const rows = await allGenera()
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [['subfamily', 'tribe', 'genus', 'author'].map(q).join(',')]
      .concat(rows.map((r) => [r.subfamily, r.tribe, r.genus, r.author].map(q).join(',')))
      .join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `WID_genera_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  } finally {
    downloading.value = false
  }
}
</script>
