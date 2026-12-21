<template>
  <div class="wid-home bg-base-background">
    <PageHeader
      eyebrow="Cite & reuse"
      title="How to cite WID"
      subtitle="A formal data paper for WID is in preparation. Until it is published, please cite the database as shown below."
    />

    <div class="container mx-auto px-4 pt-12 sm:pt-16">
      <div
        class="rounded-2xl p-6 bg-amber-50 ring-1 ring-amber-200 dark:bg-amber-400/10 dark:ring-amber-400/20 flex items-start gap-3"
      >
        <HomeIcon
          name="warning"
          class="h-6 w-6 flex-shrink-0 text-amber-600 dark:text-amber-400"
        />
        <p class="text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/80">
          <strong class="font-semibold">WID is a work in progress.</strong>
          Not all subfamilies are fully covered and some taxa are still being
          verified. Before using WID data in a publication, check the
          <RouterLink
            to="/subfamilies"
            class="font-semibold underline underline-offset-2"
            >subfamily status table</RouterLink
          >.
        </p>
      </div>
    </div>

    <HomeCite
      :show-more="false"
      class="!bg-transparent !border-0"
    />

    <GbifPublisherCard section-class="pb-12" />

    <section class="container mx-auto px-4 pb-16">
      <h2 class="text-2xl font-bold tracking-tight">WID logos</h2>
      <p class="mt-2 max-w-2xl text-base-content/70">
        Free to use in talks, posters and papers that cite or present WID. The icon version is the
        official logo; the photo version is for title slides and posters.
      </p>
      <div class="mt-6 grid gap-6 sm:grid-cols-2">
        <figure
          v-for="logo in logos"
          :key="logo.file"
          class="rounded-2xl p-6 bg-base-foreground ring-1 ring-base-border flex flex-col"
        >
          <img
            :src="img(logo.file + '-white.png')"
            :alt="logo.alt"
            class="mx-auto h-56 w-auto object-contain"
            loading="lazy"
          />
          <figcaption class="mt-4 text-sm">
            <span class="font-semibold">{{ logo.label }}</span>
            <span class="block mt-2 flex flex-wrap gap-3">
              <a
                :href="img(logo.file + '.png')"
                download
                class="underline underline-offset-2"
                >PNG, transparent</a
              >
              <a
                :href="img(logo.file + '-white.png')"
                download
                class="underline underline-offset-2"
                >PNG, white background</a
              >
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  </div>
</template>

<script setup>
import PageHeader from './components/Home/PageHeader.vue'
import HomeIcon from './components/Home/HomeIcon.vue'
import HomeCite from './components/Home/HomeCite.vue'
import GbifPublisherCard from './components/Home/GbifPublisherCard.vue'

const { base_url = '/' } = __APP_ENV__
const img = (file) => (base_url + '/images/' + file).replace('//', '/')
const logos = [
  { file: 'wid-logo', label: 'Icon logo (official)', alt: 'WID logo: white wasp on a blue square, with WID and World Ichneumonidae Database below' },
  { file: 'wid-logo-photo', label: 'Photo logo (title slides, posters)', alt: 'WID logo: photograph of a blue ichneumonid wasp, with WID and World Ichneumonidae Database below' }
]
</script>
