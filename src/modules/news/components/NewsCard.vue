<template>
  <article
    class="group relative flex flex-col cursor-pointer rounded-2xl bg-base-foreground ring-1 ring-base-border/40 hover:ring-primary-color/50 dark:hover:ring-secondary-color/50 hover:shadow-lg transition-all p-6"
  >
    <div
      v-if="date"
      class="flex items-center gap-2 text-xs font-medium text-base-content/55"
    >
      <IconCalendar class="h-3.5 w-3.5" />
      <time>{{ news.createdAt }}</time>
      <span
        v-if="news.type"
        class="ml-auto rounded-full bg-base-muted/60 px-2 py-0.5 text-[11px] uppercase tracking-wide"
        >{{ typeLabel(news.type) }}</span
      >
    </div>

    <h3 class="mt-3 text-lg font-semibold leading-snug text-base-content">
      <!-- the title link covers the whole card (after:absolute inset-0), so the entire card is clickable -->
      <RouterLink
        :to="`/news/${news.id}`"
        class="group-hover:text-primary-color dark:group-hover:text-secondary-color after:absolute after:inset-0 after:rounded-2xl after:content-['']"
        >{{ news.title }}</RouterLink
      >
    </h3>
    <p class="mt-2 text-sm leading-relaxed text-base-content/70 line-clamp-3 flex-grow">
      {{ excerpt }}
    </p>
    <RouterLink
      :to="`/news/${news.id}`"
      tabindex="-1"
      class="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-color dark:text-secondary-color"
    >
      Read more
      <span
        aria-hidden="true"
        class="transition-transform group-hover:translate-x-1"
        >→</span
      >
    </RouterLink>
  </article>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  news: {
    type: Object,
    required: true
  },

  date: {
    type: Boolean,
    default: true
  }
})

// plain-text preview: no images or quote boxes inside the card
const excerpt = computed(() =>
  String(props.news.content || '')
    .replace(/<(img|figure)[^>]*>/gi, ' ')
    .replace(/<\/h[1-6]>/gi, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
)

const typeLabel = (t) => String(t).replace(/([a-z])([A-Z])/g, '$1 $2')
</script>
