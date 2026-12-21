<template>
  <section
    v-if="url"
    class="container mx-auto px-4"
    :class="sectionClass"
  >
    <div
      class="rounded-2xl bg-base-foreground ring-1 ring-base-border/50 p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-6 md:gap-10"
    >
      <a
        :href="url"
        target="_blank"
        rel="noopener"
        class="shrink-0"
        aria-label="GBIF – Global Biodiversity Information Facility"
      >
        <img
          :src="img('gbif-logo-green.svg')"
          alt="GBIF – Global Biodiversity Information Facility"
          class="h-12 w-auto dark:hidden"
        />
        <img
          :src="img('gbif-logo-white.svg')"
          alt="GBIF – Global Biodiversity Information Facility"
          class="h-12 w-auto hidden dark:block"
        />
      </a>
      <div class="min-w-0 flex-1">
        <h2 class="text-xl font-bold tracking-tight">WID is a data publisher on GBIF</h2>
        <p class="mt-2 text-base-content/70 leading-relaxed">
          Since December 2026 WID is an endorsed data publisher of the Global Biodiversity Information Facility
          (endorsed by GBIF-US). Our taxonomic checklist and occurrence records are published there in the Darwin
          Core standard, open for anyone to use, with a DOI for each dataset.
        </p>
      </div>
      <a
        :href="url"
        target="_blank"
        rel="noopener"
        class="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white bg-[#4E9D2D] hover:bg-[#438a26]"
      >
        WID on GBIF →
      </a>
    </div>
  </section>
</template>

<script setup>
defineProps({
  sectionClass: { type: String, default: 'py-12' }
})
const { base_url = '/', gbif_publisher_url: url } = __APP_ENV__
const img = (file) => (base_url + '/images/' + file).replace('//', '/')
</script>
