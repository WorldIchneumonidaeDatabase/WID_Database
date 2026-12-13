<template>
  <!-- Subfamily at a glance: built every night by scripts/subfamily-profiles.mjs -->
  <VCard v-if="profile || phylo">
    <VCardHeader class="flex items-baseline justify-between gap-3">
      <h2 class="text-md">{{ name }} at a glance</h2>
      <span
        v-if="profile"
        class="sfp-muted text-xs"
        >{{ fmt(profile.species) }} valid species</span
      >
    </VCardHeader>
    <VCardContent class="text-sm sfp">
      <!-- 9. Where it sits in the family (static, from the published tree) -->
      <section v-if="phylo">
        <h3 class="sfp-h">Where it sits in Ichneumonidae</h3>
        <svg
          class="sfp-tree"
          :viewBox="`0 0 ${tree.width} ${tree.height}`"
          role="img"
          :aria-label="`Relationships among the main groups of Ichneumonidae; ${name} belongs to ${phylo.group}`"
        >
          <path
            v-for="(l, i) in tree.lines"
            :key="i"
            :d="l"
            class="sfp-edge"
          />
          <g
            v-for="tip in tree.tips"
            :key="tip.name"
          >
            <rect
              v-if="tip.name === phylo.group"
              :x="tip.x + 4"
              :y="tip.y - 9"
              :width="tip.name.length * 6.6 + 14"
              height="18"
              rx="9"
              :fill="tip.color"
              fill-opacity="0.15"
            />
            <circle
              :cx="tip.x"
              :cy="tip.y"
              r="3.5"
              :fill="tip.color"
            />
            <text
              :x="tip.x + 11"
              :y="tip.y + 4"
              :fill="tip.color"
              :font-weight="tip.name === phylo.group ? 700 : 500"
              font-size="11.5"
            >
              {{ tip.name }}
            </text>
          </g>
        </svg>
        <p
          v-if="phylo.members.length > 1"
          class="sfp-note"
        >
          {{ phylo.group }}:
          <template
            v-for="(m, i) in phylo.members"
            :key="m"
            ><strong v-if="m === name">{{ m }}</strong><span v-else>{{ m }}</span>{{ i < phylo.members.length - 1 ? ' · ' : '' }}</template
          >
        </p>
        <p
          v-if="phylo.note"
          class="sfp-note"
        >
          {{ name }} was {{ phylo.note }}.
        </p>
        <p class="sfp-note sfp-muted">
          After
          <a
            :href="PHYLOGENY_SOURCE.doi"
            target="_blank"
            rel="noopener"
            class="sfp-link-inline"
            :title="PHYLOGENY_SOURCE.full"
            >{{ PHYLOGENY_SOURCE.short }}</a
          >, preferred topology; relationships among the groups vary between analyses, mainly for Labeninae and
          Orthopelmatinae.
        </p>
      </section>

      <template v-if="profile">
      <!-- 1. Description timeline -->
      <section v-if="profile.timeline?.decades?.length">
        <h3 class="sfp-h">Species described over time</h3>
        <div
          class="sfp-chart"
          role="img"
          :aria-label="`Valid species described per decade, ${firstDecade}–${lastDecade}`"
        >
          <div
            v-for="d in decadeBars"
            :key="d.decade"
            class="sfp-col"
            :title="`${d.decade}s: ${fmt(d.count)} species`"
          >
            <span
              class="sfp-bar"
              :style="{ height: d.pct + '%' }"
            />
          </div>
        </div>
        <div class="sfp-axis">
          <span
            v-for="t in axisTicks"
            :key="t.decade"
            :style="{ left: t.left + '%' }"
            >{{ t.decade }}</span
          >
        </div>
        <p
          v-if="peak"
          class="sfp-note"
        >
          Busiest decade: <strong>{{ peak.decade }}s</strong> ({{ fmt(peak.count) }} species).
          <template v-if="profile.timeline.authors?.length">
            Most species described by
            <template
              v-for="(a, i) in profile.timeline.authors.slice(0, 4)"
              :key="a.name"
              ><strong>{{ a.name }}</strong> ({{ fmt(a.count) }}){{ i < Math.min(4, profile.timeline.authors.length) - 1 ? ', ' : '.' }}</template
            >
          </template>
        </p>
      </section>

      <!-- 2. Where in the world -->
      <section v-if="profile.regions?.length">
        <h3 class="sfp-h">Where they occur</h3>
        <ul class="sfp-regions">
          <li
            v-for="r in regionBars"
            :key="r.code"
            :title="`${r.name}: ${fmt(r.count)} species recorded in WID`"
          >
            <span class="sfp-rname">{{ r.name }}</span>
            <span class="sfp-rtrack"><span
              class="sfp-rbar"
              :style="{ width: r.pct + '%' }"
            /></span>
            <span class="sfp-rnum">{{ fmt(r.count) }}</span>
          </li>
        </ul>
        <p class="sfp-note">Species with distribution records in WID, by continent (TDWG regions).</p>
      </section>

      <!-- 5. Key works -->
      <section v-if="profile.keyWorks?.length">
        <h3 class="sfp-h">Key works</h3>
        <ul class="sfp-list">
          <li
            v-for="w in profile.keyWorks"
            :key="w.author + w.year"
          >
            <span
              class="sfp-work"
              :title="w.citation || ''"
              >{{ w.author }}, {{ w.year }}</span
            >
            <span class="sfp-muted"> · {{ fmt(w.count) }} valid species described</span>
            <a
              v-if="w.doi"
              :href="w.doi.startsWith('http') ? w.doi : `https://doi.org/${w.doi}`"
              target="_blank"
              rel="noopener"
              class="sfp-link"
              >DOI</a
            >
          </li>
        </ul>
      </section>

      <!-- 6. Newest species -->
      <section
        v-if="profile.recentDescribed?.length || profile.recentAdded?.length"
        class="sfp-two"
      >
        <div v-if="profile.recentDescribed?.length">
          <h3 class="sfp-h">Most recently described</h3>
          <ul class="sfp-list">
            <li
              v-for="s in profile.recentDescribed"
              :key="s.id"
            >
              <SpeciesName :s="s" />
            </li>
          </ul>
        </div>
        <div v-if="profile.recentAdded?.length">
          <h3 class="sfp-h">Newest species pages in WID</h3>
          <ul class="sfp-list">
            <li
              v-for="s in profile.recentAdded"
              :key="s.id"
            >
              <SpeciesName :s="s" />
              <span
                v-if="s.added"
                class="sfp-muted"
              > · {{ dateLabel(s.added) }}</span>
            </li>
          </ul>
        </div>
      </section>

      <!-- 7. Fossils -->
      <section v-if="profile.fossils?.count">
        <h3 class="sfp-h">Fossils</h3>
        <p>
          <strong>{{ fmt(profile.fossils.count) }}</strong> fossil {{ profile.fossils.count === 1 ? 'species' : 'species' }}:
          <template
            v-for="(s, i) in profile.fossils.species"
            :key="s.id"
            ><SpeciesName :s="s" />{{ i < profile.fossils.species.length - 1 ? '; ' : profile.fossils.count > profile.fossils.species.length ? '…' : '' }}</template
          >
        </p>
      </section>

      <p class="sfp-foot">Counts updated {{ dateLabel(profile.generated) }}, every night from WID.</p>
      </template>
    </VCardContent>
  </VCard>
</template>

<script setup>
import { computed, h, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { GROUPS, NOTES, PHYLOGENY_SOURCE, TREE, groupOf } from './phylogeny.js'

const props = defineProps({
  otuId: { type: [Number, String], required: true },
  taxon: { type: Object, default: undefined }
})

const profile = ref(null)
const isSubfamily = computed(() => /Subfamily$/.test(props.taxon?.rank_string || ''))
const name = computed(() => props.taxon?.name || profile.value?.name || '')

// Phylogeny: the group this subfamily belongs to
const phylo = computed(() => {
  if (!isSubfamily.value) return null
  const group = groupOf(name.value)
  if (!group) return null
  return { group, members: GROUPS[group].members, note: NOTES[name.value] || '' }
})

// Cladogram layout from the nested TREE array: tips on the right, one row each
const tree = (() => {
  const ROW = 24
  const STEP = 26
  const tips = []
  const lines = []
  const depthOf = (n) => (Array.isArray(n) ? 1 + Math.max(...n.map(depthOf)) : 0)
  const maxDepth = depthOf(TREE)
  const tipX = 8 + maxDepth * STEP
  function walk(node, depth) {
    const x = 8 + depth * STEP
    if (!Array.isArray(node)) {
      const y = 12 + tips.length * ROW
      tips.push({ name: node, x: tipX, y, color: GROUPS[node]?.color || '#666' })
      lines.push(`M${x} ${y}H${tipX}`)
      return y
    }
    const ys = node.map((c) => walk(c, depth + 1))
    const y = (Math.min(...ys) + Math.max(...ys)) / 2
    lines.push(`M${x + STEP} ${Math.min(...ys)}V${Math.max(...ys)}`)
    lines.push(`M${x} ${y}H${x + STEP}`)
    return y
  }
  walk(TREE, -1)
  return { tips, lines, width: tipX + 150, height: tips.length * ROW + 4 }
})()
const fmt = (n) => Number(n || 0).toLocaleString('en-US')
const dateLabel = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

// The nightly file of this site, else the published site's (so `npm run dev` shows it too)
async function load(id) {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
  const site = String(__APP_ENV__?.project_url || '').replace(/\/$/, '')
  const siteUrl = site && (site.startsWith('http') ? site : 'https://' + site)
  const urls = [`${base}data/subfamilies/${id}.json`]
  if (siteUrl && siteUrl !== location.origin) urls.push(`${siteUrl}/data/subfamilies/${id}.json`)
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-cache' })
      if (res.ok) return await res.json()
    } catch {
      // next
    }
  }
  return null
}

watch(
  () => props.taxon?.id,
  async (id) => {
    profile.value = null
    if (!id || !isSubfamily.value) return
    const data = await load(id)
    if (props.taxon?.id === id) profile.value = data
  },
  { immediate: true }
)

// Timeline: every decade from the first to the last, empty ones included
const decadeBars = computed(() => {
  const list = profile.value?.timeline?.decades || []
  if (!list.length) return []
  const by = Object.fromEntries(list.map((d) => [d.decade, d.count]))
  const max = Math.max(...list.map((d) => d.count))
  const out = []
  for (let d = list[0].decade; d <= list[list.length - 1].decade; d += 10) {
    const count = by[d] || 0
    out.push({ decade: d, count, pct: count ? Math.max(3, Math.round((count / max) * 100)) : 0 })
  }
  return out
})
const firstDecade = computed(() => decadeBars.value[0]?.decade)
const lastDecade = computed(() => decadeBars.value.at(-1)?.decade)
const axisTicks = computed(() => {
  const bars = decadeBars.value
  if (!bars.length) return []
  const step = bars.length > 20 ? 50 : bars.length > 8 ? 30 : 20
  return bars
    .map((b, i) => ({ decade: b.decade, left: ((i + 0.5) / bars.length) * 100 }))
    .filter((t, i, all) => t.decade % step === 0 || i === 0 || i === all.length - 1)
    .filter((t, i, all) => i === 0 || t.left - all[i - 1].left > 9)
})
const peak = computed(() => [...decadeBars.value].sort((a, b) => b.count - a.count)[0])

const regionBars = computed(() => {
  const list = profile.value?.regions || []
  const max = Math.max(1, ...list.map((r) => r.count))
  return list.map((r) => ({ ...r, pct: Math.max(2, Math.round((r.count / max) * 100)) }))
})

// A species name, linked to its page when it has one
const SpeciesName = (p) => {
  const inner = [h('span', { class: 'sfp-name', innerHTML: p.s.html }), h('span', { class: 'sfp-muted' }, ` ${p.s.author || ''}`)]
  return p.s.otuId
    ? h(RouterLink, { to: { name: 'otus-id-overview', params: { id: p.s.otuId } }, class: 'sfp-namelink' }, () => inner)
    : h('span', inner)
}
SpeciesName.props = ['s']
</script>

<style scoped>
.sfp section + section {
  margin-top: 1.1rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(var(--color-base-border), 0.35);
}
.sfp-h {
  margin-bottom: 0.45rem;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(var(--color-base-content), 0.55);
}
.sfp-muted {
  color: rgba(var(--color-base-content), 0.55);
}
.sfp-note {
  margin-top: 0.45rem;
  font-size: 0.78rem;
  color: rgba(var(--color-base-content), 0.7);
}
.sfp-tree {
  display: block;
  width: 100%;
  max-width: 19rem;
  height: auto;
}
.sfp-edge {
  fill: none;
  stroke: rgba(var(--color-base-content), 0.45);
  stroke-width: 1.4;
}
.sfp-link-inline {
  color: rgb(var(--color-primary));
  text-decoration: underline;
}
.sfp-foot {
  margin-top: 1rem;
  font-size: 0.7rem;
  color: rgba(var(--color-base-content), 0.45);
}
/* timeline */
.sfp-chart {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 84px;
  border-bottom: 1px solid rgba(var(--color-base-border), 0.7);
}
.sfp-col {
  flex: 1 1 0;
  height: 100%;
  display: flex;
  align-items: flex-end;
}
.sfp-col:hover .sfp-bar {
  opacity: 0.75;
}
.sfp-bar {
  display: block;
  width: 100%;
  border-radius: 3px 3px 0 0;
  background: rgb(var(--color-primary));
}
:global(.dark) .sfp-bar {
  background: #38bdf8;
}
.sfp-axis {
  position: relative;
  height: 1.1rem;
  font-size: 0.68rem;
  color: rgba(var(--color-base-content), 0.55);
}
.sfp-axis span {
  position: absolute;
  top: 0.15rem;
  transform: translateX(-50%);
  white-space: nowrap;
}
/* regions */
.sfp-regions li {
  display: grid;
  grid-template-columns: 10.5rem 1fr 3rem;
  align-items: center;
  gap: 0.6rem;
  padding: 0.12rem 0;
}
.sfp-rname {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sfp-rtrack {
  height: 0.5rem;
  border-radius: 999px;
  background: rgba(var(--color-base-muted), 0.5);
  overflow: hidden;
}
.sfp-rbar {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: rgb(var(--color-primary));
}
:global(.dark) .sfp-rbar {
  background: #38bdf8;
}
.sfp-rnum {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
/* lists */
.sfp-list li {
  padding: 0.12rem 0;
}
.sfp-work {
  font-weight: 600;
}
.sfp-link {
  margin-left: 0.4rem;
  font-size: 0.72rem;
  color: rgb(var(--color-primary));
}
.sfp-name :deep(i),
.sfp :deep(i) {
  font-style: italic;
}
.sfp-namelink {
  color: inherit;
}
.sfp-namelink:hover .sfp-name {
  color: rgb(var(--color-primary));
  text-decoration: underline;
}
.sfp-two {
  display: grid;
  gap: 1rem;
}
@media (min-width: 640px) {
  .sfp-two {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 480px) {
  .sfp-regions li {
    grid-template-columns: 7.5rem 1fr 2.5rem;
  }
}
</style>
