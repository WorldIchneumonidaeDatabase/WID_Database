<template>
  <div class="wid-home bg-base-background">
    <VSpinner
      v-if="isLoading"
      full-screen
    />

    <header class="wid-news-header text-white">
      <div class="container mx-auto px-4 py-12 sm:py-16 max-w-6xl">
        <RouterLink
          to="/news"
          class="inline-flex items-center gap-1.5 text-sm font-medium text-white/70 hover:text-white"
        >
          ← All news
        </RouterLink>
        <h1
          v-if="news"
          class="mt-4 text-3xl sm:text-4xl font-bold tracking-tight leading-tight"
        >
          {{ news.title }}
        </h1>
        <p
          v-if="news && (show_author || show_date)"
          class="mt-3 text-white/70"
        >
          <template v-if="show_author && news.creator">{{ news.creator }}</template>
          <template v-if="show_author && news.creator && show_date"> · </template>
          <template v-if="show_date">{{ news.createdAt }}</template>
        </p>
        <h1
          v-if="!isLoading && !news"
          class="mt-4 text-3xl font-bold"
        >
          News item not found
        </h1>
      </div>
    </header>

    <section
      v-if="news"
      class="container mx-auto px-4 max-w-6xl -mt-6 pb-16 relative z-10"
    >
      <article class="rounded-2xl bg-base-foreground ring-1 ring-base-border/40 shadow-xl shadow-black/5 overflow-hidden">
        <!-- cover: the post's first image, shown contained (logos stay small, photos stay whole) -->
        <div
          v-if="body.cover"
          class="wid-news-cover flex items-center justify-center px-6 py-8 sm:py-10 border-b border-base-border/40"
        >
          <img
            :src="body.cover.src"
            :alt="body.cover.alt"
            :class="body.cover.isGraphic ? 'max-h-32 sm:max-h-44' : 'max-h-[28rem] rounded-xl'"
            class="w-auto max-w-full object-contain"
          />
        </div>
        <div
          class="wid-news-body prose sm:prose-lg dark:prose-invert leading-relaxed max-w-none px-6 py-8 sm:px-12 sm:py-12"
          v-html="body.html"
        />
      </article>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { News } from '../services/News'
import { useRoute } from 'vue-router'
import { makeNews } from '../adapters/makeNews'

const route = useRoute()
const newsId = route.params.id
const news = ref(null)
const isLoading = ref(true)

const { news_module = {} } = __APP_ENV__

const { news_page: { show_author = true, show_date = true } = {} } = news_module

// Light post-processing of the TaxonWorks HTML:
// - the first image (if the post starts with one) becomes the cover
// - other images become figures, with the alt text as caption
// - external links open in a new tab
const body = computed(() => {
  const html = news.value?.content || ''
  if (typeof DOMParser === 'undefined' || !html) return { html, cover: null }
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const root = doc.body.firstElementChild
  let cover = null
  const first = root.firstElementChild
  const firstImg = first && (first.tagName === 'IMG' ? first : first.tagName === 'P' && first.children.length === 1 && first.textContent.trim() === '' ? first.querySelector('img') : null)
  if (firstImg) {
    const src = firstImg.getAttribute('src') || ''
    // logos and graphics (PNG/SVG) are shown small; photos larger
    cover = { src, alt: firstImg.getAttribute('alt') || '', isGraphic: /\.(png|svg)(\?|$)/i.test(src) }
    first.remove()
  }
  root.querySelectorAll('img').forEach((img) => {
    const fig = doc.createElement('figure')
    const holder = img.parentElement?.tagName === 'P' && img.parentElement.textContent.trim() === '' ? img.parentElement : img
    holder.replaceWith(fig)
    img.setAttribute('loading', 'lazy')
    fig.appendChild(img)
    const alt = img.getAttribute('alt')
    if (alt) {
      const cap = doc.createElement('figcaption')
      cap.textContent = alt
      fig.appendChild(cap)
    }
  })
  root.querySelectorAll('a[href^="http"]').forEach((a) => {
    if (!a.getAttribute('href').includes(location.host)) {
      a.setAttribute('target', '_blank')
      a.setAttribute('rel', 'noopener')
    }
  })
  return { html: root.innerHTML, cover }
})

News.find(newsId)
  .then(({ data }) => {
    news.value = makeNews(data)
  })
  .catch(() => {})
  .finally(() => {
    isLoading.value = false
  })
</script>

<style scoped>
.wid-news-header {
  background:
    radial-gradient(50rem 20rem at 90% 0%, rgba(42, 98, 183, 0.45), transparent 60%),
    linear-gradient(180deg, #0f1b33 0%, #13223f 100%);
}

.wid-news-cover {
  background: radial-gradient(30rem 12rem at 50% 0%, rgba(42, 98, 183, 0.12), transparent 70%);
}

/* lead paragraph (the first > quote of a post) */
.wid-news-body :deep(blockquote) {
  font-style: normal;
  font-weight: 400;
  border-left: 4px solid #2a62b7;
  background: rgba(42, 98, 183, 0.08);
  border-radius: 0 0.75rem 0.75rem 0;
  padding: 0.9rem 1.25rem;
  margin: 0 0 2rem;
  quotes: none;
}
.wid-news-body :deep(blockquote p::before),
.wid-news-body :deep(blockquote p::after) {
  content: none;
}
.wid-news-body :deep(blockquote h3) {
  margin-top: 0.2rem;
  margin-bottom: 0.4rem;
}

/* images as framed figures with captions */
.wid-news-body :deep(figure) {
  margin: 2rem 0;
}
.wid-news-body :deep(figure img) {
  display: block;
  margin: 0 auto;
  max-height: 32rem;
  width: auto;
  max-width: 100%;
  object-fit: contain;
  border-radius: 0.75rem;
  box-shadow: 0 10px 30px -12px rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(127, 127, 127, 0.25);
}
.wid-news-body :deep(figcaption) {
  text-align: center;
  font-size: 0.875rem;
  margin-top: 0.6rem;
  opacity: 0.75;
}

/* headings, links */
.wid-news-body :deep(h3) {
  margin-top: 2rem;
}
.wid-news-body :deep(a) {
  overflow-wrap: anywhere;
}
</style>
