<template>
  <div class="wid-home bg-base-background min-h-screen">
    <PageHeader
      eyebrow="About"
      title="How to use WID"
      subtitle="A short guide to finding names, browsing the classification, downloading data and citing what you use."
    />

    <section class="container mx-auto px-4 py-8 sm:py-12">
      <nav class="mb-10 flex flex-wrap gap-2">
        <a
          href="#sitemap"
          class="gd-chip rounded-full bg-primary-color px-3 py-1 text-sm font-semibold"
          style="color: #fff !important"
          @click.prevent="go('sitemap')"
          >Site map</a
        >
        <a
          v-for="s in sections"
          :key="s.id"
          :href="`#${s.id}`"
          class="gd-chip rounded-full bg-base-foreground px-3 py-1 text-sm ring-1 ring-base-border/50 hover:ring-primary-color"
          @click.prevent="go(s.id)"
          >{{ s.title }}</a
        >
      </nav>

      <div class="grid gap-6 lg:grid-cols-2">
        <article
          v-for="(s, i) in sections"
          :id="s.id"
          :key="s.id"
          class="scroll-mt-24 rounded-2xl bg-base-foreground p-6 sm:p-8 ring-1 ring-base-border/40"
        >
          <div class="flex items-baseline gap-3">
            <span class="gd-num">{{ i + 1 }}</span>
            <h2 class="text-xl font-semibold">{{ s.title }}</h2>
          </div>
          <p class="mt-3 leading-relaxed text-base-content/75">{{ s.text }}</p>
          <ul class="mt-4 space-y-2 text-sm">
            <li
              v-for="tip in s.tips"
              :key="tip"
              class="gd-tip"
            >
              {{ tip }}
            </li>
          </ul>
          <div class="mt-5 flex flex-wrap gap-2">
            <RouterLink
              v-for="l in s.links"
              :key="l.to"
              :to="l.to"
              class="inline-flex items-center rounded-lg bg-primary-color px-4 py-2 text-sm font-semibold text-primary-content hover:opacity-90"
              >{{ l.label }} →</RouterLink
            >
          </div>
        </article>
      </div>

      <div
        id="sitemap"
        class="mt-10 scroll-mt-24 rounded-2xl p-6 sm:p-8 ring-1 ring-base-border/40"
      >
        <h2 class="mb-6 text-xl font-semibold">Site map</h2>
        <SiteMap detailed />
      </div>

      <div class="mt-10 rounded-2xl p-6 sm:p-8 ring-1 ring-base-border/40">
        <h2 class="text-lg font-semibold">A note on “checked” and “not yet checked”</h2>
        <p class="mt-2 max-w-3xl leading-relaxed text-base-content/75">
          Every valid species in WID has a name, an author and a place in the classification. Species that an editor
          has already checked against the literature also have their own page, with the catalogue of names,
          references, distribution and, where available, images and host records. Names without a page are shown as
          “not yet checked”: their record has not yet been reviewed by an editor.
        </p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { useHead } from '@unhead/vue'
import PageHeader from '~/pages/components/Home/PageHeader.vue'
import SiteMap from '~/pages/components/Home/SiteMap.vue'

useHead({ title: 'How to use WID - World Ichneumonidae Database (WID)' })

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

const sections = [
  {
    id: 'search',
    title: 'Find a name',
    text: 'Type a genus, species, reference or author in the search box on the home page and pick a suggestion.',
    tips: [
      'Start typing a few letters: suggestions appear as you type.',
      'If you search a synonym, its page tells you the current valid name.',
      'A taxon page shows the valid name, its synonyms, the original description, type information, distribution and references.',
      'Use “Show in the classification” on a taxon page to see where it sits in the family.'
    ],
    links: [{ label: 'Go to the search', to: '/' }]
  },
  {
    id: 'classification',
    title: 'Browse the classification',
    text: 'The classification tree lists all 41 subfamilies, their tribes and genera, with the number of species in each. Open any branch to go down to species.',
    tips: ['Use the search box above the tree to jump to a genus.', 'Download the full list of genera as a CSV file.'],
    links: [{ label: 'Classification', to: '/classification' }]
  },
  {
    id: 'overviews',
    title: 'Subfamily and genus overviews',
    text: 'Each subfamily and genus has an overview page: species counts, photographs, a map of where they occur, how the group was described over time, and recorded hosts.',
    tips: [
      'Click a country or realm on the map to list its species and download them.',
      'Compare all subfamilies side by side from the Subfamilies menu.'
    ],
    links: [
      { label: 'Compare subfamilies', to: '/subfamilies' },
      { label: 'Example: Ophion', to: '/genera/Ophion' }
    ]
  },
  {
    id: 'checklists',
    title: 'Country checklists',
    text: 'Build a checklist of the species recorded from any country, grouped by subfamily, and download it.',
    tips: ['Some national checklists are being prepared and are temporarily held back; this is noted on the page.'],
    links: [{ label: 'Country checklists', to: '/checklist' }]
  },
  {
    id: 'data',
    title: 'Specimens, types, hosts and images',
    text: 'Specimen and occurrence records can be filtered and downloaded in Darwin Core format. Type specimens, host records and images each have their own page.',
    tips: ['Every list on these pages can be downloaded as CSV.', 'Host records reflect what is entered in WID so far, not the whole literature.'],
    links: [
      { label: 'Specimen data', to: '/resources/tw/filter/dwc_otus' },
      { label: 'Type depositories', to: '/depositories' },
      { label: 'Browse by host', to: '/hosts' },
      { label: 'Image gallery', to: '/gallery' }
    ]
  },
  {
    id: 'literature',
    title: 'Literature',
    text: 'Search the bibliography behind every name, see who described the species of Ichneumonidae, request a PDF, or send us a publication we are missing.',
    tips: ['Each reference on a taxon page links to the full bibliographic record and its DOI when available.'],
    links: [
      { label: 'Bibliography', to: '/resources/tw/filter/bibliography' },
      { label: 'Who described Ichneumonidae', to: '/authors' }
    ]
  },
  {
    id: 'cite',
    title: 'Cite WID',
    text: 'Every page has a ready-made citation at the bottom. For data you downloaded, cite the data release you used.',
    tips: ['Cite the original publications for nomenclatural acts, and WID for the compiled data.'],
    links: [
      { label: 'How to cite', to: '/cite' },
      { label: 'Data releases', to: '/releases' }
    ]
  },
  {
    id: 'contribute',
    title: 'Help improve WID',
    text: 'Found a mistake or a missing record? Tell us. Specialists who would like to help check species pages are welcome to get in touch.',
    tips: ['Reports go straight to the WID editors.'],
    links: [
      { label: 'Report an error', to: '/report-error' },
      { label: 'How to help', to: '/help' }
    ]
  }
]
</script>

<style scoped>
.gd-chip {
  color: rgb(var(--color-base-content)) !important;
}
.gd-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 999px;
  font-weight: 700;
  font-size: 0.9rem;
  color: #fff;
  background: rgb(var(--color-primary));
  flex: none;
}
.gd-tip {
  position: relative;
  padding-left: 1.1rem;
  color: rgba(var(--color-base-content), 0.75);
}
.gd-tip::before {
  content: '';
  position: absolute;
  left: 0.2rem;
  top: 0.55em;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background: rgb(var(--color-secondary, var(--color-primary)));
}
</style>
