<template>
  <component :is="currentLayout">
    <router-view />
  </component>
</template>

<script setup>
import { useHead } from '@unhead/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { loadUserLayouts } from './utils'
import ApplicationLayout from '@/layout/Application.vue'

const DEFAULT_LAYOUT = 'default'
const route = useRoute()
const userLayouts = loadUserLayouts()

const currentLayout = computed(() => {
  const layouts = {
    [DEFAULT_LAYOUT]: ApplicationLayout,
    ...userLayouts
  }

  return layouts[route.meta?.layout || DEFAULT_LAYOUT] || ApplicationLayout
})

// Each fixed page gets its own tab title (config/seo.yml → page_titles); taxon and
// key pages set theirs themselves, which takes precedence over this one.
const PAGE_TITLES = Object.fromEntries(
  Object.entries(__APP_ENV__.page_titles || {}).map(([k, v]) => [k.toLowerCase().replace(/\/$/, ''), v])
)
const pageTitle = computed(() => {
  const label = PAGE_TITLES[route.path.toLowerCase().replace(/\/$/, '')]
  return label ? `${label} - ${__APP_ENV__.project_name}` : __APP_ENV__.project_name
})

useHead({
  title: pageTitle,
  meta: __APP_ENV__.metadata
})
</script>
