<template>
  <li
    :id="`cl-${node.id}`"
    class="cl-node"
    :class="{ 'cl-focus': focusId === node.id }"
  >
    <div class="cl-row">
      <button
        v-if="expandable"
        type="button"
        class="cl-toggle"
        :aria-expanded="isOpen"
        :aria-label="`${isOpen ? 'Close' : 'Open'} ${node.name}`"
        @click="toggle"
      >
        <span :class="['cl-caret', isOpen && 'cl-caret--open']">▸</span>
      </button>
      <span
        v-else
        class="cl-toggle"
      />
      <span class="cl-rank">{{ node.rank }}</span>
      <component
        :is="link ? RouterLink : 'span'"
        :to="link || undefined"
        class="cl-name"
        :class="node.rank === 'subfamily' && 'font-semibold'"
        ><span v-html="node.html" /><span class="cl-author">{{ node.author ? ' ' + node.author : '' }}</span></component
      >
      <span
        v-if="node.rank !== 'species' && (node.species || node.rank === 'subfamily')"
        class="cl-count"
        :title="countTitle"
      >
        <template v-if="node.species || stats">
          {{ nf(node.counted || node.rank !== 'subfamily' ? node.species : stats?.total) }} spp.
          <span
            v-if="notYet"
            class="cl-notyet"
            >({{ nf(notYet) }} not yet checked)</span
          >
        </template>
      </span>
      <span
        v-else-if="node.rank === 'species' && !curated"
        class="cl-notyet"
        >not yet checked</span
      >
      <span
        v-if="loadingHere"
        class="cl-loading"
        >loading…</span
      >
      <span
        v-else-if="isOpen && node.rank === 'subfamily' && node.loaded && !node.counted"
        class="cl-loading"
        >counting species…</span
      >
    </div>

    <ul
      v-if="isOpen && node.children.length"
      class="cl-children"
    >
      <TreeNode
        v-for="c in shownChildren"
        :key="c.id"
        :node="c"
        :open="open"
        :focus-id="focusId"
        :max-depth="maxDepth"
        :depth="depth + 1"
        @toggle="(n) => $emit('toggle', n)"
      />
      <li
        v-if="node.children.length > shownChildren.length"
        class="cl-more"
      >
        <button
          type="button"
          @click="showAll = true"
        >
          Show all {{ nf(node.children.length) }}
        </button>
      </li>
    </ul>
  </li>
</template>

<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

defineOptions({ name: 'TreeNode' })

const props = defineProps({
  node: { type: Object, required: true },
  open: { type: Object, required: true }, // id → true
  focusId: { type: Number, default: 0 },
  stats: { type: Object, default: null }, // subfamily counts before it is loaded
  maxDepth: { type: Number, default: 99 },
  depth: { type: Number, default: 0 }
})
const emit = defineEmits(['toggle'])

const nf = (n) => Number(n || 0).toLocaleString('en-US')
const isOpen = computed(() => !!props.open[props.node.id])
const expandable = computed(
  () => props.depth < props.maxDepth && props.node.rank !== 'species' && (props.node.rank === 'subfamily' || props.node.children.length)
)
const loadingHere = computed(() => isOpen.value && props.node.rank === 'subfamily' && !props.node.loaded)
const curated = computed(() => props.node.curated > 0)
const notYet = computed(() => {
  if (props.node.rank === 'subfamily' && !props.node.counted) return props.stats?.notYet || 0
  return props.node.species - props.node.curated
})
const countTitle = computed(() => `Valid species: ${nf(props.node.species - notYet.value)} checked, with a page; ${nf(notYet.value)} not yet checked`)
function toggle() {
  emit('toggle', props.node)
}

// subfamilies and genera open their overview; species their taxon page
const link = computed(() => {
  const n = props.node
  if (n.rank === 'subfamily') return `/subfamilies/${n.name}`
  if (n.rank === 'genus') return `/genera/${n.name}`
  if (n.otuId) return { name: 'otus-id-overview', params: { id: n.otuId } }
  return null
})

const showAll = ref(false)
const shownChildren = computed(() =>
  showAll.value || props.node.children.length <= 200 ? props.node.children : props.node.children.slice(0, 200)
)
</script>
