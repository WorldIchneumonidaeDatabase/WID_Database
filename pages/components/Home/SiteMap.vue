<template>
  <!-- Map of the site as a tree, built from the header menu (config/header.yml),
       so it always matches the navigation. `detailed` adds a line on each page. -->
  <nav
    class="wm"
    aria-label="Map of the site"
  >
    <div class="wm-root">
      <img
        :src="header_logo_url || '/icon-192.png'"
        alt=""
        class="wm-logo"
      />
      <span>World Ichneumonidae Database</span>
    </div>
    <div
      class="wm-trunk"
      aria-hidden="true"
    />

    <ul class="wm-branches">
      <li
        v-for="(b, i) in branches"
        :key="b.label"
        class="wm-branch"
        :style="{ '--c': COLORS[i % COLORS.length] }"
      >
        <component
          :is="b.link ? RouterLink : 'div'"
          :to="b.link || undefined"
          :class="['wm-node', { link: b.link }]"
        >
          <span class="wm-title">{{ b.label }}</span>
          <span
            v-if="NOTES[b.link]"
            class="wm-note"
            >{{ NOTES[b.link] }}</span
          >
        </component>

        <ul
          v-if="b.children.length"
          class="wm-leaves"
        >
          <li
            v-for="c in b.children"
            :key="c.link"
          >
            <a
              v-if="/^https?:/.test(c.link)"
              :href="c.link"
              target="_blank"
              rel="noopener"
              class="wm-leaf"
            >
              <span class="wm-leaf-title">{{ c.label }} ↗</span>
            </a>
            <RouterLink
              v-else
              :to="c.link"
              class="wm-leaf"
            >
              <span class="wm-leaf-title">{{ c.label }}</span>
              <span
                v-if="detailed && NOTES[c.link]"
                class="wm-note"
                >{{ NOTES[c.link] }}</span
              >
            </RouterLink>
          </li>
        </ul>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

defineProps({ detailed: { type: Boolean, default: false } })

const { header_links = [], header_logo_url } = __APP_ENV__

// one colour per branch
const COLORS = ['#2a62b7', '#e0a526', '#3c7d4e', '#b8463a', '#7a5ab8', '#2a8a9a']

// A line on what each page is for
const NOTES = {
  '/': 'Search, figures and the latest additions',
  '/classification': 'The whole family as a tree',
  '/subfamilies': 'All 41 subfamilies side by side',
  '/genera/Ophion': 'Species, map, history and hosts of each genus',
  '/resources/tw/filter/dwc_otus': 'Filter and download specimen records',
  '/checklist': 'Species of any country, by subfamily',
  '/depositories': 'Where the type specimens are kept',
  '/hosts': 'Ichneumonids by host order, family and species',
  '/gallery': 'Every photograph and figure in WID',
  '/keys': 'Interactive identification keys',
  '/recenttaxa': 'Names added or updated recently',
  '/releases': 'Citable snapshots of the data',
  '/resources/tw/filter/bibliography': 'All references behind the names',
  '/authors': 'Who described the species, and when',
  '/RecentReferences': 'References added recently',
  '/request-pdf': 'Ask for a publication you cannot access',
  '/submit-publication': 'Send us a paper that is missing',
  '/about': 'The project and the team',
  '/guide': 'How to find things on this site',
  '/numbers': 'WID in figures, and how it grew',
  '/news': 'Project news',
  '/cite': 'How to cite WID and its data',
  '/help': 'Ways to contribute',
  '/report-error': 'Tell the editors about a mistake'
}

const branches = computed(() =>
  header_links
    .filter((l) => l.label && (l.link || l.submenu))
    .map((l) => ({
      label: l.label,
      link: l.submenu?.length ? null : l.link,
      children: [
        ...(l.submenu || []).map((s) => ({ label: s.label, link: s.link })),
        // the Subfamilies menu lists names, not pages: add the genus overviews
        ...(l.mega === 'subfamilies' ? [{ label: 'Genus overviews', link: '/genera/Ophion' }] : [])
      ]
    }))
)
</script>

<style scoped>
.wm {
  --line: rgba(var(--color-base-border), 0.9);
}
.wm-root {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: max-content;
  max-width: 100%;
  margin: 0 auto;
  padding: 0.5rem 1.2rem 0.5rem 0.55rem;
  border-radius: 999px;
  background: #13223f;
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #fff;
  font-size: 1.05rem;
  font-weight: 700;
}
.wm-logo {
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
}
.wm-trunk {
  width: 2px;
  height: 1.6rem;
  margin: 0 auto;
  background: var(--line);
}
.wm-branches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
}
.wm-branch {
  position: relative;
  padding: 1.6rem 0.4rem 0.5rem;
}
/* the bar joining the branches, and each branch's stub */
.wm-branch::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--line);
}
.wm-branch:first-child::before {
  left: 50%;
}
.wm-branch:last-child::before {
  right: 50%;
}
.wm-branch::after {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: 2px;
  height: 1.6rem;
  background: var(--line);
}
.wm-node {
  position: relative;
  z-index: 1;
  display: block;
  padding: 0.65rem 0.7rem 0.7rem;
  border-radius: 10px;
  background: rgb(var(--color-base-foreground));
  border: 1px solid rgba(var(--color-base-border), 0.7);
  border-top: 4px solid var(--c);
  color: rgb(var(--color-base-content)) !important;
  text-align: center;
}
.wm-node.link:hover {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}
.wm-node.link:hover .wm-title {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.wm-title {
  display: block;
  font-size: 1rem;
  font-weight: 700;
}
.wm-note {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.72rem;
  font-weight: 400;
  line-height: 1.3;
  color: rgba(var(--color-base-content), 0.6);
}
.wm-leaves {
  margin: 0 0 0 1rem;
  border-left: 2px solid var(--line);
  padding: 0.1rem 0 0.2rem;
}
.wm-leaves > li {
  position: relative;
}
.wm-leaves > li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 1.15rem;
  width: 0.65rem;
  height: 2px;
  background: var(--line);
}
.wm-leaf {
  display: block;
  margin: 0.4rem 0 0 0.65rem;
  padding: 0.35rem 0.55rem;
  border-radius: 8px;
  border-left: 3px solid var(--c);
  background: rgba(var(--color-base-foreground), 0.7);
  color: rgb(var(--color-base-content)) !important;
}
.wm-leaf:hover {
  background: rgb(var(--color-base-foreground));
}
.wm-leaf:hover .wm-leaf-title {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.wm-leaf-title {
  display: block;
  font-weight: 600;
  font-size: 0.85rem;
  line-height: 1.25;
}
</style>
