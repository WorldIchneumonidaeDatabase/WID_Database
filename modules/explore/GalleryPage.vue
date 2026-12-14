<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="Data & tools"
      title="Image gallery"
      :subtitle="`Photographs and figures of Ichneumonidae in WID${total ? ` — ${nf(total)} images` : ''}.`"
    />

    <section class="container mx-auto px-4 py-8 sm:py-10">
      <div class="mb-6 flex flex-wrap items-center gap-3">
        <label class="text-sm text-base-content/70">Subfamily</label>
        <select
          v-model="subfamilyId"
          class="rounded-md border border-base-border bg-base-foreground px-2 py-1.5 text-sm"
        >
          <option :value="FAMILY_ID">All Ichneumonidae</option>
          <option
            v-for="s in subfamilies"
            :key="s.id"
            :value="s.id"
          >
            {{ s.name }}
          </option>
        </select>
        <span
          v-if="!loading"
          class="text-sm text-base-content/60"
          >{{ nf(total) }} image{{ total === 1 ? '' : 's' }}</span
        >
        <RouterLink
          v-if="subfamilyId !== FAMILY_ID"
          :to="`/subfamilies/${subfamilyName}`"
          class="ml-auto text-sm font-semibold text-primary-color dark:text-secondary-color hover:underline"
        >
          {{ subfamilyName }} overview →
        </RouterLink>
      </div>

      <div class="gl-grid">
        <figure
          v-for="(im, i) in images"
          :key="im.id"
          class="gl-item"
        >
          <button
            type="button"
            class="block w-full"
            :aria-label="`Open image ${i + 1}`"
            @click="index = i"
          >
            <img
              :src="im.medium"
              :alt="im.caption || 'Ichneumonidae image'"
              loading="lazy"
            />
          </button>
          <figcaption>
            <span class="gl-name">
              <RouterLink
                v-if="im.otuId"
                :to="{ name: 'otus-id-overview', params: { id: im.otuId } }"
                class="text-primary-color dark:text-secondary-color hover:underline"
                ><i>{{ im.taxon }}</i></RouterLink
              >
              <i v-else-if="im.taxon">{{ im.taxon }}</i>
              <span
                v-else-if="im.resolving"
                class="text-base-content/45"
                >…</span
              >
              <span
                v-else
                class="text-base-content/45"
                >Taxon not linked yet</span
              >
              <span
                v-if="im.taxon && im.author"
                class="font-normal text-base-content/60"
                >{{ ' ' + im.author }}</span
              >
            </span>
            <span
              v-if="im.caption && im.caption !== im.taxon"
              class="gl-cap"
              :title="im.caption"
              >{{ im.caption }}</span
            >
            <span class="truncate text-base-content/55">{{ im.license }}</span>
          </figcaption>
        </figure>
      </div>

      <p
        v-if="loading"
        class="mt-6 text-base-content/60"
      >
        Loading images…
      </p>
      <p
        v-else-if="!images.length"
        class="mt-6 text-base-content/60"
      >
        No images yet for this group.
      </p>
      <div
        v-if="!loading && images.length < total"
        class="mt-8 text-center"
      >
        <button
          type="button"
          class="rounded-lg bg-primary-color px-5 py-2.5 text-sm font-semibold text-primary-content hover:opacity-90"
          @click="loadMore"
        >
          Load more ({{ nf(total - images.length) }} left)
        </button>
      </div>
    </section>

    <ImageLightbox
      v-if="index !== null && images[index]"
      :images="images"
      :index="index"
      :next="index < images.length - 1"
      :previous="index > 0"
      @close="index = null"
      @next="index++"
      @previous="index--"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useHead } from '@unhead/vue'
import { makeAPIRequest } from '@/utils/request'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import ImageLightbox from '~/panels/_shared/ImageLightbox.vue'
import { FAMILY_ID, RANK, nf } from './wid.js'

useHead({ title: 'Image gallery - World Ichneumonidae Database (WID)' })

const PER = 48
const subfamilies = ref([])
const subfamilyId = ref(FAMILY_ID)
const images = ref([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const index = ref(null)
let run = 0

const subfamilyName = computed(() => subfamilies.value.find((s) => s.id === subfamilyId.value)?.name || '')

onMounted(async () => {
  try {
    const { data } = await makeAPIRequest.get('/taxon_names.json', {
      params: { taxon_name_id: [FAMILY_ID], descendants: true, validity: true, rank: [RANK.subfamily], per: 100 }
    })
    subfamilies.value = (data || []).map((t) => ({ id: t.id, name: t.cached || t.name })).sort((a, b) => a.name.localeCompare(b.name))
  } catch {}
})

// The taxon an image shows. OTU depictions carry it in their label ("Name: …");
// specimen depictions (CollectionObject / FieldOccurrence) are looked up in their
// Darwin Core record, which also gives the taxon page.
const DWC = { CollectionObject: 'collection_objects', FieldOccurrence: 'field_occurrences' }
const dwcCache = new Map()
// "Ophion matti Johansson, 2019: (Otu)." → { name: 'Ophion matti', author: 'Johansson, 2019' }
const AUTHOR = /\s+(\(?[A-Z][^\d()]*,?\s*\d{4}\)?)\.?$/
const nameFromLabel = (label = '') => {
  const s = String(label)
    .replace(/^(CollectionObject|FieldOccurrence)\s+\d+;\s*[^:]*:\s*/, '')
    .split(/:\s|\.\s|:$/)[0]
    .replace(/\s*\((CollectionObject|FieldOccurrence|Otu)\)\.?$/, '')
    .trim()
  const m = s.match(AUTHOR)
  return m ? { name: s.slice(0, m.index).trim(), author: m[1] } : { name: s, author: '' }
}

function shape(im) {
  const deps = im.depictions || []
  const caption = deps.map((d) => d.caption).find(Boolean) || ''
  const otu = deps.find((d) => d.depiction_object_type === 'Otu')
  const spec = deps.find((d) => DWC[d.depiction_object_type])
  return {
    ...im,
    caption,
    license: im.attribution?.license?.name || im.attribution?.label || '',
    otuId: otu?.depiction_object_id || null,
    ...(() => {
      const n = nameFromLabel(otu ? otu.label : spec?.figure_label || '')
      return { taxon: n.name, author: n.author }
    })(),
    spec: spec && !otu ? { type: spec.depiction_object_type, id: spec.depiction_object_id } : null,
    resolving: !!(spec && !otu)
  }
}

// fill in the taxon (and its page) of specimen images, a few requests at a time
async function resolveTaxa(list, mine) {
  const todo = list.filter((im) => im.spec)
  for (let i = 0; i < todo.length; i += 8) {
    await Promise.all(
      todo.slice(i, i + 8).map(async (im) => {
        const key = `${im.spec.type}:${im.spec.id}`
        if (!dwcCache.has(key)) {
          dwcCache.set(
            key,
            makeAPIRequest
              .get(`/${DWC[im.spec.type]}/${im.spec.id}/dwc`)
              .then(({ data }) => ({ name: data.scientificName || '', author: data.scientificNameAuthorship || '', otuId: data.otu_id || null }))
              .catch(() => ({}))
          )
        }
        const d = await dwcCache.get(key)
        if (mine !== run) return
        const live = images.value.find((x) => x.id === im.id)
        if (!live) return
        const name = d.name ? d.name.replace(d.author || '§', '').trim() : ''
        if (name) {
          live.taxon = name
          live.author = d.author || live.author
        }
        live.otuId = d.otuId || live.otuId
        live.resolving = false
      })
    )
  }
}

async function fetchPage(p) {
  const mine = ++run
  loading.value = true
  try {
    const { data, headers } = await makeAPIRequest.get('/images', {
      params: { 'taxon_name_id[]': [subfamilyId.value], per: PER, page: p, extend: ['depictions', 'attribution'] }
    })
    if (mine !== run) return
    total.value = Number(headers['pagination-total']) || 0
    const list = (data || []).filter((im) => im.medium).map(shape)
    images.value = p === 1 ? list : [...images.value, ...list]
    page.value = p
    resolveTaxa(list, mine)
  } catch {
    if (p === 1) images.value = []
  }
  if (mine === run) loading.value = false
}
const loadMore = () => fetchPage(page.value + 1)

watch(subfamilyId, () => {
  index.value = null
  fetchPage(1)
}, { immediate: true })
</script>

<style scoped>
.gl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.9rem;
}
.gl-item {
  border-radius: 0.75rem;
  overflow: hidden;
  background: rgb(var(--color-base-foreground));
  box-shadow: 0 0 0 1px rgba(var(--color-base-border), 0.4);
  display: flex;
  flex-direction: column;
}
.gl-item img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  background: rgba(var(--color-base-border), 0.25);
  transition: transform 0.2s;
}
.gl-item button:hover img {
  transform: scale(1.03);
}
.gl-item figcaption {
  padding: 0.45rem 0.6rem 0.55rem;
  font-size: 0.72rem;
  line-height: 1.3;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.gl-name {
  font-size: 0.78rem;
  font-weight: 500;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.gl-cap {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
