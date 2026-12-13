<template>
  <!-- Header menu: every subfamily, grouped as in the family tree (Santos et al. 2026) -->
  <div
    ref="root"
    class="relative"
    @keydown.escape="open = false"
  >
    <button
      type="button"
      class="flex items-center gap-2 text-primary-content"
      aria-haspopup="true"
      :aria-expanded="open"
      @click="toggle"
    >
      {{ label }}
      <IconArrowDown :class="['size-3 stroke-[3] transition-transform', open && 'rotate-180']" />
    </button>

    <div
      v-if="open"
      class="nsf-panel fixed left-1/2 z-50 -translate-x-1/2 rounded-xl bg-base-background text-base-content shadow-xl ring-1 ring-base-border/50"
      role="menu"
      :style="{ top: top + 'px' }"
      @click="onClick"
    >
      <RouterLink
        :to="link || '/subfamilies'"
        class="nsf-compare m-3 flex items-center justify-between gap-4 rounded-lg px-4 py-3"
        role="menuitem"
      >
        <span>
          <span class="block text-sm font-semibold">Compare all {{ names.length }} subfamilies</span>
          <span class="block text-xs opacity-75">Genera, species and how complete each one is in WID, side by side</span>
        </span>
        <span aria-hidden="true">→</span>
      </RouterLink>

      <div class="px-5 pb-1 text-[11px] font-bold uppercase tracking-wider text-base-content/50">
        Open a subfamily overview
      </div>
      <ul class="nsf-list px-4 pb-4 pt-1">
        <li
          v-for="m in names"
          :key="m"
        >
          <RouterLink
            :to="`/subfamilies/${m}`"
            class="nsf-link block rounded px-1.5 py-0.5 text-sm"
            role="menuitem"
            >{{ m }}</RouterLink
          >
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { GROUPS } from '~/panels/PanelSubfamilyProfile/phylogeny.js'

defineProps({
  label: { type: String, required: true },
  link: { type: String, default: '/subfamilies' }
})

const open = ref(false)
const top = ref(64)

// The panel is centred on the window, just below the header
function toggle(e) {
  top.value = Math.round(e.currentTarget.getBoundingClientRect().bottom + 12)
  open.value = !open.value
}
const root = useTemplateRef('root')

// All subfamilies, alphabetically
const names = Object.values(GROUPS)
  .flatMap((g) => g.members)
  .sort((a, b) => a.localeCompare(b))

function onClick(e) {
  if (e.target.closest('a')) open.value = false
}
function onOutside(e) {
  if (root.value && !root.value.contains(e.target)) open.value = false
}
onMounted(() => document.addEventListener('click', onOutside))
onBeforeUnmount(() => document.removeEventListener('click', onOutside))
</script>

<style scoped>
.nsf-link {
  color: rgb(var(--color-base-content));
}
.nsf-link:hover,
.nsf-link:focus-visible {
  background: rgb(var(--color-base-foreground));
  color: rgb(var(--color-primary));
}
.nsf-panel {
  width: min(46rem, calc(100vw - 2rem));
}
.nsf-list {
  columns: 4 9rem;
  column-gap: 1rem;
}
.nsf-compare {
  background: rgb(var(--color-primary));
  color: rgb(var(--color-primary-content));
}
.nsf-compare:hover {
  opacity: 0.92;
}
</style>
