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
            <span
              class="gl-cap [&_i]:italic"
              :title="im.caption"
              >{{ im.caption || ' ' }}</span
            >
            <span class="flex items-center gap-2 text-base-content/55">
              <span class="truncate">{{ im.license }}</span>
              <RouterLink
                v-if="im.otuId"
                :to="{ name: 'otus-id-overview', params: { id: im.otuId } }"
                class="ml-auto shrink-0 font-semibold text-primary-color dark:text-secondary-color hover:underline"
                >Taxon page →</RouterLink
              >
            </span>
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

function shape(im) {
  const deps = im.depictions || []
  const caption = deps.map((d) => d.caption).find(Boolean) || ''
  const otu = deps.find((d) => d.depiction_object_type === 'Otu')
  return {
    ...im,
    caption,
    license: im.attribution?.license?.name || im.attribution?.label || '',
    otuId: otu?.depiction_object_id || null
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
.gl-cap {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 1.9em;
}
</style>
