<template>
  <component :is="currentLayout">
    <router-view />
  </component>
</template>

<script setup>
import { useHead } from '@unhead/vue'
import { computed, watch } from 'vue'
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

// One canonical address per page, so search engines do not treat the same page reached
// with or without a trailing slash, with ?query parameters or through an OTU tab as
// duplicates. Matches the addresses written by scripts/seo-pages.mjs (trailing slash;
// taxon pages at /otus/<id>/overview/).
const SITE = ('https://' + String(__APP_ENV__.project_url || '').replace(/^https?:\/\//, '')).replace(/\/$/, '')
function canonicalPath(p) {
  const otu = p.match(/^\/otus\/(\d+)(\/|$)/)
  if (otu) return `/otus/${otu[1]}/overview/`
  return p.endsWith('/') ? p : `${p}/`
}
if (typeof document !== 'undefined' && SITE !== 'https://') {
  watch(
    () => route.path,
    (p) => {
      const href = SITE + canonicalPath(p || '/')
      let link = document.querySelector('link[rel="canonical"]')
      if (!link) {
        link = document.createElement('link')
        link.rel = 'canonical'
        document.head.appendChild(link)
      }
      link.href = href
      document.querySelector('meta[property="og:url"]')?.setAttribute('content', href)
    },
    { immediate: true }
  )
}
</script>
