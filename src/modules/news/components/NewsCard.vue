<template>
  <article
    class="group relative flex cursor-pointer overflow-hidden rounded-2xl bg-base-foreground ring-1 ring-base-border/40 hover:ring-primary-color/50 dark:hover:ring-secondary-color/50 hover:shadow-lg transition-all"
    :class="featured ? 'flex-col md:flex-row' : 'flex-col'"
  >
    <!-- cover: the post's first image -->
    <div
      v-if="cover"
      class="wid-card-cover shrink-0 flex items-center justify-center border-base-border/40"
      :class="[
        featured ? 'md:w-2/5 border-b md:border-b-0 md:border-r' : 'border-b',
        cover.isGraphic ? 'p-6 h-40' : 'h-44',
        featured && 'md:h-auto md:min-h-[14rem]'
      ]"
    >
      <img
        :src="cover.src"
        :alt="cover.alt"
        loading="lazy"
        :class="cover.isGraphic ? 'max-h-full max-w-full object-contain' : 'h-full w-full object-cover'"
      />
    </div>

    <div
      class="flex flex-1 flex-col p-6"
      :class="featured && 'md:p-8'"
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

      <h3
        class="mt-3 font-semibold leading-snug text-base-content"
        :class="featured ? 'text-xl sm:text-2xl' : 'text-lg'"
      >
        <!-- the title link covers the whole card (after:absolute inset-0), so the entire card is clickable -->
        <RouterLink
          :to="`/news/${news.id}`"
          class="group-hover:text-primary-color dark:group-hover:text-secondary-color after:absolute after:inset-0 after:rounded-2xl after:content-['']"
          >{{ news.title }}</RouterLink
        >
      </h3>
      <p
        class="mt-2 text-sm leading-relaxed text-base-content/70 flex-grow"
        :class="featured ? 'line-clamp-4 sm:text-base' : 'line-clamp-3'"
      >
        {{ excerpt }}
      </p>
      <span
        class="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-color dark:text-secondary-color"
        aria-hidden="true"
      >
        Read more
        <span class="transition-transform group-hover:translate-x-1">→</span>
      </span>
    </div>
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
  },

  // wide layout, image on the left (used when there is a single news item)
  featured: {
    type: Boolean,
    default: false
  }
})

// first image of the post
const cover = computed(() => {
  const m = String(props.news.content || '').match(/<img[^>]*src="([^"]+)"[^>]*>/i)
  if (!m) return null
  const alt = (m[0].match(/alt="([^"]*)"/i) || [])[1] || ''
  return { src: m[1], alt, isGraphic: /\.(png|svg)(\?|$)/i.test(m[1]) }
})

// plain-text preview: no images or quote boxes, headings end with a full stop, about 260 characters
const excerpt = computed(() => {
  const text = String(props.news.content || '')
    .replace(/<(img|figure)[^>]*>/gi, ' ')
    .replace(/<\/(h[1-6]|p|li|blockquote)>/gi, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/([.:;])(\s*\.)+/g, '$1')
    .replace(/^[.\s]+/, '')
    .trim()
  const max = props.featured ? 360 : 240
  return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text
})

const typeLabel = (t) => String(t).replace(/([a-z])([A-Z])/g, '$1 $2')
</script>

<style scoped>
.wid-card-cover {
  background: radial-gradient(20rem 10rem at 50% 0%, rgba(42, 98, 183, 0.1), transparent 70%);
}
</style>
