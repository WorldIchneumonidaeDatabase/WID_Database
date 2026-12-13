<template>
  <!-- Expandable classification of Ichneumonidae: subfamily → tribe → genus → species -->
  <div class="cl">
    <p
      v-if="!state.ready"
      class="text-sm text-base-content/60"
    >
      Loading the subfamilies…
    </p>
    <ul
      v-else
      class="cl-root"
      :class="compact && 'cl-root--compact'"
    >
      <TreeNode
        v-for="sf in state.subfamilies"
        :key="sf.id"
        :node="sf"
        :open="open"
        :focus-id="focusId"
        :stats="statsOf(sf)"
        :max-depth="compact ? 2 : 99"
        @toggle="toggle"
      />
    </ul>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, watch } from 'vue'
import TreeNode from './TreeNode.vue'
import { useClassification } from './useClassification.js'
import { useSubfamilyStats } from '~/pages/components/subfamilies/useSubfamilyStats.js'

const props = defineProps({
  // compact: subfamilies → tribes and genera only (home page)
  compact: { type: Boolean, default: false },
  focusId: { type: Number, default: 0 }
})
const emit = defineEmits(['focused'])

const { state, loadSubfamilies, loadSubfamily, loadPages, pathTo } = useClassification()
const { stats } = useSubfamilyStats()
const open = reactive({})

// before a subfamily is loaded, its numbers come from the Subfamilies page counts
const statsOf = (sf) => {
  const s = stats.value?.[sf.name]
  return s ? { total: (s.species || 0) + (s.speciesNameOnly || 0), notYet: s.speciesNameOnly || 0 } : null
}

async function toggle(n) {
  open[n.id] = !open[n.id]
  if (!open[n.id]) return
  if (n.rank === 'subfamily') {
    await loadSubfamily(n)
    // links to the genus pages fill in afterwards; the genera are already on screen
    loadPages(n.children.flatMap((c) => [c, ...c.children]).filter((c) => c.rank !== 'species')).catch(() => {})
  } else {
    loadPages(n.children).catch(() => {})
  }
}

// Open the tree down to one taxon and scroll to it
async function focusOn(id) {
  if (!id) return
  const path = await pathTo(id)
  if (!path.length) return
  const sf = state.byId[path[0]]
  if (!sf) return
  await loadSubfamily(sf)
  // a species is only in the tree once the second step is done
  for (let i = 0; i < 60 && !state.byId[path.at(-1)]; i++) await new Promise((r) => setTimeout(r, 250))
  for (const pid of path.slice(0, -1)) {
    open[pid] = true
    const n = state.byId[pid]
    if (n) await loadPages(n.children)
  }
  const target = path.at(-1)
  emit('focused', target)
  await nextTick()
  document.getElementById(`cl-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

onMounted(async () => {
  await loadSubfamilies()
  if (props.focusId) focusOn(props.focusId)
})
watch(
  () => props.focusId,
  (id) => state.ready && focusOn(id)
)

defineExpose({ focusOn, open })
</script>

<style>
.cl-root,
.cl-children {
  list-style: none;
  margin: 0;
  padding: 0;
}
.cl-children {
  margin-left: 1.15rem;
  padding-left: 0.6rem;
  border-left: 1px solid rgba(var(--color-base-border), 0.6);
}
.cl-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.15rem 0.5rem;
  padding: 0.2rem 0.25rem;
  border-radius: 0.375rem;
  font-size: 0.9rem;
}
.cl-row:hover {
  background: rgba(var(--color-base-muted), 0.35);
}
.cl-focus > .cl-row {
  background: rgba(var(--color-primary), 0.12);
  box-shadow: inset 3px 0 0 rgb(var(--color-primary));
}
.cl-toggle {
  display: inline-flex;
  width: 1rem;
  justify-content: center;
  color: rgba(var(--color-base-content), 0.6);
}
.cl-caret {
  display: inline-block;
  transition: transform 0.15s;
}
.cl-caret--open {
  transform: rotate(90deg);
}
.cl-rank {
  min-width: 4.6rem;
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(var(--color-base-content), 0.45);
}
.cl-name {
  color: rgb(var(--color-base-content));
}
a.cl-name:hover {
  color: rgb(var(--color-primary));
  text-decoration: underline;
}
.cl-name i {
  font-style: italic;
}
.cl-author {
  color: rgba(var(--color-base-content), 0.55);
}
.cl-count {
  margin-left: auto;
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--color-base-content), 0.65);
}
.cl-notyet {
  margin-left: 0.35rem;
  font-size: 0.7rem;
  color: rgb(180 83 9);
}
.dark .cl-notyet {
  color: rgb(252 211 77);
}
.cl-loading {
  font-size: 0.72rem;
  color: rgba(var(--color-base-content), 0.5);
}
.cl-more button {
  margin: 0.2rem 0 0.2rem 1.5rem;
  font-size: 0.78rem;
  font-weight: 600;
  color: rgb(var(--color-primary));
}
</style>
