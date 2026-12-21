<template>
  <section class="wid-hero relative overflow-x-clip text-white">
    <div
      class="container mx-auto px-4 pt-12 pb-28 sm:pt-16 lg:pt-20 lg:pb-36 grid lg:grid-cols-12 gap-10 items-center relative"
    >
      <div class="lg:col-span-6 xl:col-span-6 relative z-20">
        <p
          class="inline-flex items-center gap-2 rounded-full bg-white/10 ring-1 ring-white/15 px-3 py-1 text-xs font-medium uppercase tracking-wider text-secondary-color"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-secondary-color" />
          Darwin wasps of the world
        </p>

        <h1
          class="mt-5 text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.05]"
        >
          World Ichneumonidae
          <span class="block text-secondary-color">Database</span>
        </h1>

        <p class="mt-5 max-w-xl text-lg text-white/75 leading-relaxed">
          An open, expert-curated catalogue of the names, literature,
          distribution, images and specimens of Ichneumonidae, one of the
          most species-rich families of animals.
        </p>

        <div class="wid-search mt-8 max-w-xl">
          <GlobalSearch
            autofocus
            placeholder="Search a taxon, reference or author, e.g. Ichneumon or Townes"
          />
        </div>

        <ul class="mt-5 flex flex-wrap gap-2 text-sm">
          <li
            v-for="link in quickLinks"
            :key="link.to"
          >
            <RouterLink
              :to="link.to"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/10 hover:bg-white/20 ring-1 ring-white/10 text-white/90 hover:text-white transition-colors"
            >
              <HomeIcon
                :name="link.icon"
                class="h-4 w-4 text-secondary-color"
              />
              {{ link.label }}
            </RouterLink>
          </li>
        </ul>
      </div>

      <figure class="lg:col-span-6 relative order-first lg:order-none">
        <div
          class="absolute inset-0 m-auto h-3/4 w-3/4 rounded-full bg-primary-color/40 blur-3xl"
          aria-hidden="true"
        />
        <img
          :src="waspUrl"
          alt="A metallic blue ichneumonid wasp in lateral view"
          class="relative mx-auto w-full max-w-sm sm:max-w-md lg:max-w-none drop-shadow-2xl"
          width="654"
          height="352"
        />
        <!-- GBIF data publisher badge, centred under the wasp -->
        <a
          v-if="gbifUrl"
          :href="gbifUrl"
          target="_blank"
          rel="noopener"
          class="wid-gbif-badge relative z-10 mx-auto mt-6 lg:mt-8 flex w-fit items-center gap-3 rounded-2xl px-4 py-2.5 bg-white/10 backdrop-blur-md ring-1 ring-white/20 shadow-lg shadow-black/20 hover:bg-white/15 hover:ring-white/35 transition-colors"
        >
          <img
            :src="gbifLogo"
            alt="GBIF"
            class="h-8 w-auto"
          />
          <span class="border-l border-white/25 pl-3 text-left leading-tight">
            <span class="block text-[11px] uppercase tracking-wider text-white/60">Endorsed</span>
            <span class="block text-sm font-semibold text-white">Data publisher on GBIF</span>
          </span>
        </a>
      </figure>
    </div>
  </section>
</template>

<script setup>
import HomeIcon from './HomeIcon.vue'
import GlobalSearch from '../Search/GlobalSearch.vue'

const { base_url = '/', gbif_publisher_url: gbifUrl } = __APP_ENV__
const waspUrl = (base_url + '/images/logoWid_wasp.png').replace('//', '/')
const gbifLogo = (base_url + '/images/gbif-logo-white.svg').replace('//', '/')

const quickLinks = [
  { label: 'Subfamilies', to: '/subfamilies', icon: 'table' },
  { label: 'Keys', to: '/keys', icon: 'key' },
  { label: 'Bibliography', to: '/resources/tw/filter/bibliography', icon: 'book' },
  { label: 'Specimen data', to: '/resources/tw/filter/dwc_otus', icon: 'database' }
]
</script>

<style scoped>
.wid-hero {
  background:
    radial-gradient(60rem 30rem at 85% 30%, rgba(42, 98, 183, 0.45), transparent 60%),
    radial-gradient(40rem 20rem at 0% 100%, rgba(243, 182, 55, 0.12), transparent 60%),
    linear-gradient(180deg, #0f1b33 0%, #13223f 100%);
}

</style>
