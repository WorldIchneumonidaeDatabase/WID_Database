<template>
  <div class="wid-home bg-base-background">
    <VSpinner
      v-if="isLoading"
      full-screen
    />

    <header class="wid-news-header text-white">
      <div class="container mx-auto px-4 py-12 sm:py-16 max-w-7xl">
        <RouterLink
          to="/news"
          class="inline-flex items-center gap-1.5 text-sm font-medium text-white/70 hover:text-white"
        >
          ← All news
        </RouterLink>
        <div
          v-if="news"
          class="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider"
        >
          <span class="rounded-full bg-white/10 px-2.5 py-1 text-white/85">{{ typeLabel }}</span>
          <span class="text-white/60">{{ readingTime }} min read</span>
        </div>
        <h1
          v-if="news"
          class="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight max-w-4xl"
        >
          {{ news.title }}
        </h1>
        <p
          v-if="news && (show_author || show_date)"
          class="mt-4 text-white/70"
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
      class="container mx-auto px-4 max-w-7xl -mt-6 pb-16 relative z-10"
    >
      <div class="grid gap-8 lg:grid-cols-12">
        <!-- Article -->
        <article
          class="lg:col-span-8 min-w-0 rounded-2xl bg-base-foreground ring-1 ring-base-border/40 shadow-xl shadow-black/5 overflow-hidden"
        >
          <!-- cover: the post's first image, shown contained (logos stay small, photos stay whole) -->
          <div
            v-if="body.cover"
            class="wid-news-cover flex items-center justify-center px-6 py-8 sm:py-10 border-b border-base-border/40"
          >
            <img
              :src="body.cover.src"
              :alt="body.cover.alt"
              :class="body.cover.isGraphic ? 'max-h-32 sm:max-h-44' : 'max-h-[28rem] rounded-xl cursor-zoom-in'"
              class="w-auto max-w-full object-contain"
              @click="!body.cover.isGraphic && openZoom(body.cover.src, body.cover.alt)"
            />
          </div>
          <div
            ref="bodyEl"
            class="wid-news-body prose sm:prose-lg dark:prose-invert leading-relaxed max-w-none px-6 py-8 sm:px-12 sm:py-12"
            @click="onBodyClick"
            v-html="body.html"
          />

          <!-- previous / next -->
          <nav
            v-if="prev || next"
            class="grid sm:grid-cols-2 gap-px bg-base-border/40 border-t border-base-border/40"
            aria-label="More news"
          >
            <RouterLink
              v-if="prev"
              :to="`/news/${prev.id}`"
              class="group bg-base-foreground p-5 sm:p-6 hover:bg-base-muted/30"
            >
              <span class="text-xs font-semibold uppercase tracking-wider text-base-content/50">← Newer</span>
              <span class="mt-1 block font-semibold leading-snug group-hover:text-primary-color dark:group-hover:text-secondary-color">{{ prev.title }}</span>
            </RouterLink>
            <span
              v-else
              class="hidden sm:block bg-base-foreground"
            />
            <RouterLink
              v-if="next"
              :to="`/news/${next.id}`"
              class="group bg-base-foreground p-5 sm:p-6 text-right hover:bg-base-muted/30"
            >
              <span class="text-xs font-semibold uppercase tracking-wider text-base-content/50">Older →</span>
              <span class="mt-1 block font-semibold leading-snug group-hover:text-primary-color dark:group-hover:text-secondary-color">{{ next.title }}</span>
            </RouterLink>
          </nav>
        </article>

        <!-- Sidebar -->
        <aside class="lg:col-span-4 min-w-0">
          <div class="lg:sticky lg:top-6 space-y-5">
            <!-- table of contents, with the section being read highlighted -->
            <nav
              v-if="body.toc.length > 1"
              class="wid-side-card bg-base-foreground hidden lg:block overflow-hidden !p-0"
              aria-label="In this post"
            >
              <div class="h-1 bg-base-muted/40">
                <div
                  class="h-full bg-primary-color dark:bg-secondary-color transition-[width] duration-150"
                  :style="{ width: `${progress}%` }"
                />
              </div>
              <div class="p-5">
                <div class="flex items-center justify-between">
                  <h2 class="wid-side-title">In this post</h2>
                  <span class="text-[11px] text-base-content/50">{{ progress >= 99 ? 'Done' : `${readingLeft} min left` }}</span>
                </div>
                <ol class="mt-3 relative border-l border-base-border/60">
                  <li
                    v-for="(h, i) in body.toc"
                    :key="h.id"
                  >
                    <a
                      :href="`#${h.id}`"
                      class="wid-toc-link group flex gap-3 -ml-px border-l-2 py-1.5 pl-4 pr-2 text-sm leading-snug transition-colors"
                      :class="[
                        activeId === h.id
                          ? 'border-primary-color dark:border-secondary-color text-base-content font-semibold'
                          : 'border-transparent text-base-content/65 hover:text-base-content hover:border-base-border',
                        { 'pl-7 text-[13px]': h.level > 2 && hasH2 }
                      ]"
                      @click.prevent="scrollTo(h.id)"
                    >
                      <span
                        class="tabular-nums text-xs pt-px"
                        :class="activeId === h.id ? 'text-primary-color dark:text-secondary-color' : 'text-base-content/40'"
                        >{{ String(i + 1).padStart(2, '0') }}</span
                      >
                      <span>{{ h.text }}</span>
                    </a>
                  </li>
                </ol>
                <button
                  type="button"
                  class="mt-4 text-xs font-medium text-base-content/55 hover:text-base-content"
                  @click="toTop"
                >
                  ↑ Back to top
                </button>
              </div>
            </nav>

            <!-- links found in the post -->
            <div
              v-if="body.links.length"
              class="wid-side-card bg-base-foreground"
            >
              <h2 class="wid-side-title">Links</h2>
              <ul class="mt-3 space-y-2">
                <li
                  v-for="l in body.links"
                  :key="l.href"
                >
                  <a
                    :href="l.href"
                    target="_blank"
                    rel="noopener"
                    class="group flex items-center gap-3 rounded-lg p-2 -mx-2 hover:bg-base-muted/40"
                  >
                    <span
                      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-base-muted/50 text-xs"
                      aria-hidden="true"
                      >↗</span
                    >
                    <span class="min-w-0">
                      <span class="block text-sm font-medium truncate group-hover:text-primary-color dark:group-hover:text-secondary-color">{{ l.label }}</span>
                      <span class="block text-xs text-base-content/55 truncate">{{ l.host }}</span>
                    </span>
                  </a>
                </li>
              </ul>
            </div>

            <!-- WID at a glance: live counts, as on the home page -->
            <div class="wid-side-card bg-base-foreground">
              <h2 class="wid-side-title">WID at a glance</h2>
              <dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                <div
                  v-for="g in glance"
                  :key="g.label"
                >
                  <dd class="text-xl font-bold tabular-nums leading-none">
                    <span v-if="g.value !== null">{{ g.value.toLocaleString('en-US') }}</span>
                    <span
                      v-else
                      class="inline-block h-5 w-14 rounded bg-base-muted/50 animate-pulse align-middle"
                    />
                  </dd>
                  <dt class="mt-1 text-xs text-base-content/60">{{ g.label }}</dt>
                </div>
              </dl>
              <RouterLink
                to="/numbers"
                class="mt-4 inline-block text-sm font-semibold text-primary-color dark:text-secondary-color"
                >WID in numbers →</RouterLink
              >
            </div>

            <!-- more news -->
            <div
              v-if="more.length"
              class="wid-side-card bg-base-foreground"
            >
              <h2 class="wid-side-title">More from WID</h2>
              <ul class="mt-3 space-y-3">
                <li
                  v-for="m in more"
                  :key="m.id"
                >
                  <RouterLink
                    :to="`/news/${m.id}`"
                    class="group block"
                  >
                    <span class="block text-xs text-base-content/55">{{ m.createdAt }}</span>
                    <span class="block text-sm font-medium leading-snug group-hover:text-primary-color dark:group-hover:text-secondary-color">{{ m.title }}</span>
                  </RouterLink>
                </li>
              </ul>
              <RouterLink
                to="/news"
                class="mt-4 inline-block text-sm font-semibold text-primary-color dark:text-secondary-color"
                >All news →</RouterLink
              >
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- image zoom -->
    <Teleport to="body">
      <div
        v-if="zoom"
        class="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 p-4 sm:p-10 cursor-zoom-out"
        role="dialog"
        aria-modal="true"
        @click="zoom = null"
      >
        <img
          :src="zoom.src"
          :alt="zoom.alt"
          class="max-h-[85vh] max-w-full object-contain rounded-lg shadow-2xl"
        />
        <p
          v-if="zoom.alt"
          class="mt-3 text-sm text-white/80"
        >
          {{ zoom.alt }}
        </p>
        <button
          type="button"
          class="absolute top-4 right-4 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/20"
          aria-label="Close"
        >
          ✕
        </button>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { News } from '../services/News'
import { useRoute } from 'vue-router'
import { makeNews } from '../adapters/makeNews'
import { makeAPIRequest } from '@/utils/request'

const route = useRoute()
const news = ref(null)
const all = ref([])
const isLoading = ref(true)
const zoom = ref(null)
const activeId = ref('')
const progress = ref(0)
const bodyEl = ref(null)

const { news_module = {}, project_name = 'World Ichneumonidae Database (WID)' } = __APP_ENV__
const { news_page: { show_author = true, show_date = true } = {} } = news_module

function load(id) {
  isLoading.value = true
  News.find(id)
    .then(({ data }) => {
      news.value = makeNews(data)
    })
    .catch(() => {
      news.value = null
    })
    .finally(() => {
      isLoading.value = false
    })
}

load(route.params.id)
watch(
  () => route.params.id,
  (id) => {
    if (id) {
      load(id)
      if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
    }
  }
)

// all news, for previous / next / more
News.where({ per: 50 })
  .then(({ data }) => {
    all.value = (data || []).map(makeNews)
  })
  .catch(() => {})

// live counts (same sources as the home page): Ichneumonidae only
const FAMILY_ID = 762910
const glanceCounts = ref({ species: null, genera: null, references: null, specimens: null })
async function countNames(extra) {
  const { headers } = await makeAPIRequest('/taxon_names.json', {
    params: { page: 1, per: 1, taxon_name_id: [FAMILY_ID], descendants: true, validity: true, ...extra }
  })
  const n = Number(headers['pagination-total'])
  return Number.isFinite(n) ? n : null
}
countNames({ rank: ['NomenclaturalRank::Iczn::SpeciesGroup::Species'] }).then((n) => (glanceCounts.value.species = n)).catch(() => {})
countNames({ rank: ['NomenclaturalRank::Iczn::GenusGroup::Genus'] }).then((n) => (glanceCounts.value.genera = n)).catch(() => {})
makeAPIRequest('/stats')
  .then(({ data: { data } }) => {
    glanceCounts.value.references = Number.isFinite(data?.['Project sources']) ? data['Project sources'] : null
    glanceCounts.value.specimens = Number.isFinite(data?.['Collection objects']) ? data['Collection objects'] : null
  })
  .catch(() => {})
const glance = computed(() => [
  { label: 'Valid species', value: glanceCounts.value.species },
  { label: 'Valid genera', value: glanceCounts.value.genera },
  { label: 'References', value: glanceCounts.value.references },
  { label: 'Specimen records', value: glanceCounts.value.specimens }
])

const index = computed(() => all.value.findIndex((n) => String(n.id) === String(route.params.id)))
const prev = computed(() => (index.value > 0 ? all.value[index.value - 1] : null))
const next = computed(() => (index.value >= 0 && index.value < all.value.length - 1 ? all.value[index.value + 1] : null))
const more = computed(() =>
  all.value.filter((n) => String(n.id) !== String(route.params.id) && n.id !== prev.value?.id && n.id !== next.value?.id).slice(0, 3)
)

const typeLabel = computed(() => String(news.value?.type || 'News').replace(/([a-z])([A-Z])/g, '$1 $2'))
const plainText = computed(() => String(news.value?.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
const readingTime = computed(() => Math.max(1, Math.round(plainText.value.split(' ').length / 220)))


const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)

// Light post-processing of the TaxonWorks HTML:
// - the first image (if the post starts with one) becomes the cover
// - other images become figures (caption = alt text), clickable to zoom
// - a paragraph that is just "Label: <raw URL>" becomes a link card
// - a list whose items all start with "**Label:** short value" becomes fact tiles
// - headings get ids for the table of contents; external links open in a new tab
const body = computed(() => {
  const html = news.value?.content || ''
  const out = { html, cover: null, toc: [], links: [] }
  if (typeof DOMParser === 'undefined' || !html) return out
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const root = doc.body.firstElementChild
  const host = typeof location !== 'undefined' ? location.host : 'worldichneumonidae.com'

  // cover
  const first = root.firstElementChild
  const firstImg =
    first &&
    (first.tagName === 'IMG'
      ? first
      : first.tagName === 'P' && first.children.length === 1 && first.textContent.trim() === ''
        ? first.querySelector('img')
        : null)
  if (firstImg) {
    const src = firstImg.getAttribute('src') || ''
    out.cover = { src, alt: firstImg.getAttribute('alt') || '', isGraphic: /\.(png|svg)(\?|$)/i.test(src) }
    first.remove()
  }

  // figures
  root.querySelectorAll('img').forEach((img) => {
    const fig = doc.createElement('figure')
    const holder = img.parentElement?.tagName === 'P' && img.parentElement.textContent.trim() === '' ? img.parentElement : img
    holder.replaceWith(fig)
    img.setAttribute('loading', 'lazy')
    img.setAttribute('data-zoom', '')
    fig.appendChild(img)
    const alt = img.getAttribute('alt')
    if (alt) {
      const cap = doc.createElement('figcaption')
      cap.textContent = alt
      fig.appendChild(cap)
    }
  })

  // link cards: <p>Label: <a href=X>X</a></p>
  root.querySelectorAll('p').forEach((p) => {
    const links = p.querySelectorAll('a')
    if (links.length !== 1) return
    const a = links[0]
    const href = a.getAttribute('href') || ''
    if (!/^https?:/.test(href) || a.textContent.trim().replace(/\/$/, '') !== href.replace(/\/$/, '')) return
    // only "Label: URL" or a bare URL, not a sentence that happens to end with a link
    const before = p.textContent.replace(a.textContent, '').trim()
    if (before && !/:$/.test(before)) return
    const label = before.replace(/:$/, '').trim()
    if (label.length > 80) return
    let u
    try {
      u = new URL(href)
    } catch {
      return
    }
    const card = doc.createElement('a')
    card.className = 'wid-linkcard not-prose'
    card.setAttribute('href', href)
    card.innerHTML = `<span class="wid-linkcard-t"></span><span class="wid-linkcard-u"></span><span class="wid-linkcard-arrow" aria-hidden="true">→</span>`
    card.querySelector('.wid-linkcard-t').textContent = label || u.host.replace(/^www\./, '')
    card.querySelector('.wid-linkcard-u').textContent = u.host.replace(/^www\./, '') + (u.pathname.length > 1 ? u.pathname.slice(0, 40) + (u.pathname.length > 40 ? '…' : '') : '')
    p.replaceWith(card)
  })

  // fact tiles
  root.querySelectorAll('ul').forEach((ul) => {
    const items = [...ul.children].filter((li) => li.tagName === 'LI')
    if (items.length < 2) return
    const parsed = items.map((li) => {
      const strong = li.firstElementChild
      if (!strong || strong.tagName !== 'STRONG' || li.innerHTML.trim().indexOf('<strong') !== 0) return null
      const label = strong.textContent.replace(/:\s*$/, '').trim()
      const rest = li.cloneNode(true)
      rest.firstElementChild.remove()
      const value = rest.innerHTML.replace(/^\s*:\s*/, '').trim()
      const text = rest.textContent.replace(/^\s*:\s*/, '').trim()
      if (!label || !text || text.length > 70) return null
      return { label, value }
    })
    if (parsed.some((x) => !x)) return
    const grid = doc.createElement('div')
    grid.className = 'wid-facts not-prose'
    parsed.forEach(({ label, value }) => {
      const tile = doc.createElement('div')
      tile.className = 'wid-fact'
      tile.innerHTML = `<div class="wid-fact-l"></div><div class="wid-fact-v">${value}</div>`
      tile.firstElementChild.textContent = label
      grid.appendChild(tile)
    })
    ul.replaceWith(grid)
  })

  // headings → ids + toc (not the heading inside the lead box)
  const used = new Set()
  root.querySelectorAll('h2, h3').forEach((h) => {
    let id = slug(h.textContent) || 'section'
    while (used.has(id)) id += '-2'
    used.add(id)
    h.id = id
    if (!h.closest('blockquote')) out.toc.push({ id, text: h.textContent.trim(), level: Number(h.tagName[1]) })
  })

  // external links
  const seen = new Set()
  root.querySelectorAll('a[href^="http"]').forEach((a) => {
    const href = a.getAttribute('href')
    let u
    try {
      u = new URL(href)
    } catch {
      return
    }
    if (u.host === host) return
    a.setAttribute('target', '_blank')
    a.setAttribute('rel', 'noopener')
    if (seen.has(href)) return
    seen.add(href)
    const label = a.classList.contains('wid-linkcard') ? a.querySelector('.wid-linkcard-t').textContent : a.textContent.trim()
    out.links.push({
      href,
      host: u.host.replace(/^www\./, ''),
      label: label && label !== href ? label : u.host.replace(/^www\./, '')
    })
  })

  out.html = root.innerHTML
  return out
})

const hasH2 = computed(() => body.value.toc.some((h) => h.level === 2))

function scrollTo(id) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    activeId.value = id
    lockUntil = Date.now() + 1200
    history.replaceState(null, '', `#${id}`)
  }
}

// reading progress through the article and the section currently being read
let lockUntil = 0 // after a click in the contents, keep the clicked section highlighted

function onScroll() {
  const el = bodyEl.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const total = r.height - window.innerHeight * 0.6
  progress.value = Math.min(100, Math.max(0, total > 0 ? (-r.top / total) * 100 : 100))
  if (Date.now() < lockUntil) return
  let current = body.value.toc[0]?.id || ''
  for (const h of body.value.toc) {
    const t = document.getElementById(h.id)
    if (t && t.getBoundingClientRect().top < window.innerHeight * 0.3) current = h.id
  }
  activeId.value = current
}
const readingLeft = computed(() => Math.max(1, Math.round(readingTime.value * (1 - progress.value / 100))))

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function openZoom(src, alt) {
  zoom.value = { src, alt }
}

function onBodyClick(e) {
  const img = e.target.closest?.('img[data-zoom]')
  if (img) openZoom(img.getAttribute('src'), img.getAttribute('alt') || '')
}

function onKey(e) {
  if (e.key === 'Escape') zoom.value = null
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('scroll', onScroll)
})
watch(body, () => setTimeout(onScroll, 50))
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

.wid-side-card {
  border-radius: 1rem;
  padding: 1.25rem 1.35rem;
  box-shadow:
    0 0 0 1px rgba(127, 127, 127, 0.18),
    0 10px 30px -18px rgba(0, 0, 0, 0.35);
}
.wid-side-title {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.6;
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

/* images as framed figures with captions; click to zoom */
.wid-news-body :deep(figure) {
  margin: 2rem 0;
}
.wid-news-body :deep(figure img) {
  display: block;
  margin: 0 auto;
  max-height: 34rem;
  width: auto;
  max-width: 100%;
  object-fit: contain;
  border-radius: 0.75rem;
  box-shadow: 0 10px 30px -12px rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(127, 127, 127, 0.25);
  cursor: zoom-in;
}
.wid-news-body :deep(figcaption) {
  text-align: center;
  font-size: 0.875rem;
  margin-top: 0.6rem;
  opacity: 0.75;
}

/* link cards */
.wid-news-body :deep(.wid-linkcard) {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  column-gap: 1rem;
  margin: 1.5rem 0;
  padding: 0.9rem 1.2rem;
  border-radius: 0.9rem;
  text-decoration: none;
  box-shadow: 0 0 0 1px rgba(127, 127, 127, 0.28);
  transition: box-shadow 0.15s, background 0.15s;
}
.wid-news-body :deep(.wid-linkcard:hover) {
  background: rgba(42, 98, 183, 0.06);
  box-shadow: 0 0 0 1px rgba(42, 98, 183, 0.6);
}
.wid-news-body :deep(.wid-linkcard-t) {
  font-weight: 600;
  grid-column: 1;
}
.wid-news-body :deep(.wid-linkcard-u) {
  grid-column: 1;
  font-size: 0.8rem;
  opacity: 0.6;
  overflow-wrap: anywhere;
}
.wid-news-body :deep(.wid-linkcard-arrow) {
  grid-column: 2;
  grid-row: 1 / span 2;
  font-size: 1.2rem;
  opacity: 0.6;
}

/* fact tiles */
.wid-news-body :deep(.wid-facts) {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 0.75rem;
  margin: 1.5rem 0 2rem;
}
.wid-news-body :deep(.wid-fact) {
  border-radius: 0.8rem;
  padding: 0.8rem 1rem;
  background: rgba(42, 98, 183, 0.06);
  box-shadow: 0 0 0 1px rgba(42, 98, 183, 0.18);
}
.wid-news-body :deep(.wid-fact-l) {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.6;
}
.wid-news-body :deep(.wid-fact-v) {
  margin-top: 0.2rem;
  font-weight: 600;
  line-height: 1.35;
}

/* headings, links */
.wid-news-body :deep(h2),
.wid-news-body :deep(h3) {
  margin-top: 2rem;
  scroll-margin-top: 1.5rem;
}
.wid-news-body :deep(a) {
  overflow-wrap: anywhere;
}
</style>
