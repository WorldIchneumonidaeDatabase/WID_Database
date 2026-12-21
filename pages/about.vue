<template>
  <div class="wid-home bg-base-background">
    <PageHeader
      eyebrow="About"
      title="The people behind WID"
      subtitle="The World Ichneumonidae Database is curated by an international team of specialists who manage, check and update the data for their groups of expertise."
    >
      <RouterLink
        to="/numbers"
        class="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
      >
        WID in numbers →
      </RouterLink>
    </PageHeader>
    <AboutMap />
    <AboutList />
    <GbifPublisherCard section-class="pb-16" />
  </div>
</template>

<script setup>
import PageHeader from './components/Home/PageHeader.vue'
import AboutList from './components/Section/map/AboutList.vue'
import AboutMap from './components/Section/map/AboutMap.vue'
import GbifPublisherCard from './components/Home/GbifPublisherCard.vue'
</script>
