<template>
  <section class="bg-base-background border-t border-base-border/30">
    <div class="container mx-auto px-4 py-14 sm:py-16">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-sm font-semibold uppercase tracking-wider text-primary-color dark:text-secondary-color">Site map</h2>
          <p class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-base-content">Everything in WID</p>
        </div>
        <RouterLink
          to="/guide"
          class="text-sm font-semibold text-primary-color dark:text-secondary-color hover:underline"
        >
          How to use WID →
        </RouterLink>
      </div>
      <SiteMap />
    </div>
  </section>
</template>

<script setup>
import SiteMap from './SiteMap.vue'
</script>
