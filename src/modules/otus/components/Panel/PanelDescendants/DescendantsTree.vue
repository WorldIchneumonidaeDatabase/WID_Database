<template>
  <li
    v-if="Object.keys(taxonomy).length"
    :key="taxonomy.otu_id"
  >
    <button-expand
      v-if="!taxonomy.leaf_node"
      v-model="isTreeVisible"
      class="absolute -left-2.5"
    />
    <router-link
      class="ds-name"
      :to="{ name: 'otus-id', params: { id: taxonomy.otu_id } }"
      v-html="taxonomy.name"
    />
    <DescendantsSynonymList
      v-if="taxonomy.nomenclatural_synonyms.length"
      class="pb-4"
      :list="taxonomy.nomenclatural_synonyms"
    />
    <AnimationOpacity>
      <ul
        v-if="validDescendants.length || (!validOnly && invalidDescendants.length)"
        class="tree"
      >
        <template
          v-for="item in validDescendants"
          :key="item.otu_id"
        >
          <AnimationOpacity>
            <DescendantsTree
              v-if="isTreeVisible"
              :taxonomy="item"
              :valid-only="validOnly"
            />
          </AnimationOpacity>
        </template>
        <!-- invalid names that are not synonyms (homonyms, nomina nuda...): listed apart, never counted as taxa -->
        <li
          v-if="isTreeVisible && !validOnly && invalidDescendants.length"
          class="ds-invalid-group"
        >
          <span class="ds-invalid-title">Invalid and unavailable names ({{ invalidDescendants.length }})</span>
          <ul class="ds-invalid-list">
            <li
              v-for="item in invalidDescendants"
              :key="item.otu_id"
            >
              <router-link
                class="ds-invalid-name"
                :to="{ name: 'otus-id', params: { id: item.otu_id } }"
                v-html="item.name"
              />
              <span
                :class="['ds-badge', status.get(item.otu_id)?.kind === 'unavailable' ? 'is-unavailable' : 'is-invalid']"
                >{{ status.get(item.otu_id)?.kind === 'unavailable' ? 'Unavailable' : 'Invalid'
                }}<template v-if="status.get(item.otu_id)?.reason"> · {{ status.get(item.otu_id).reason }}</template></span
              >
            </li>
          </ul>
        </li>
      </ul>
    </AnimationOpacity>
  </li>
</template>

<script setup>
import DescendantsTree from './DescendantsTree.vue'
import DescendantsSynonymList from './DescendantsSynonymList.vue'
import TaxonWorks from '../../../services/TaxonWorks'
import { computed, ref, watch } from 'vue'
import { loadDescendantStatus } from '../../../helpers/descendantStatus.js'

const props = defineProps({
  taxonomy: {
    type: Object,
    required: true
  },

  level: {
    type: Number,
    default: 1
  },

  // only valid taxa (e.g. the family overview), no invalid or unavailable names
  validOnly: {
    type: Boolean,
    default: false
  }
})

const isTreeVisible = ref(!!props.taxonomy.descendants.length)
const descendants = ref([...props.taxonomy.descendants])

// TaxonWorks also returns invalid names that are not synonyms among the descendants (is_valid: false)
const validDescendants = computed(() => descendants.value.filter((d) => d.is_valid !== false))
const invalidDescendants = computed(() => descendants.value.filter((d) => d.is_valid === false))
const status = ref(new Map())
watch(
  invalidDescendants,
  async (list) => {
    if (!list.length || props.validOnly) return
    status.value = await loadDescendantStatus(list.map((d) => d.otu_id))
  },
  { immediate: true }
)

watch(isTreeVisible, (newVal) => {
  if (newVal) {
    loadDescendants()
  }
})

const loadDescendants = () => {
  if (descendants.value.length) {
    return
  }
  TaxonWorks.getTaxonomy(props.taxonomy.otu_id, {
    params: {
      max_descendants_depth: 1
    }
  })
    .then(({ data }) => {
      descendants.value = data.descendants
    })
    .catch(() => {})
}
</script>

<style lang="scss" scoped>
.ds-invalid-group {
  padding-top: 0.25rem;
}
.ds-invalid-title {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgb(var(--color-base-lighter, 120 120 120));
}
.ds-invalid-list {
  list-style: none;
  margin: 0.15rem 0 0.4rem 0.5rem;
  padding: 0;
}
.ds-invalid-list > li {
  border-left: none !important;
  padding: 0.05rem 0;
}
.ds-invalid-list > li:before {
  display: none !important;
}
.ds-invalid-name {
  color: rgb(var(--color-base-lighter, 120 120 120));
}
.ds-invalid-name:hover {
  text-decoration: underline;
}
.ds-badge {
  margin-left: 0.4rem;
  padding: 0 0.4rem;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 600;
  white-space: nowrap;
}
.ds-badge.is-invalid {
  background: rgba(220, 38, 38, 0.12);
  color: rgb(185, 28, 28);
}
.ds-badge.is-unavailable {
  background: rgba(120, 120, 120, 0.15);
  color: rgb(90, 90, 90);
}

.ds-name {
  font-weight: 600;
  color: rgb(var(--color-primary));
}
.ds-name:hover {
  text-decoration: underline;
}

.tree {
  list-style: none;
  margin: 0;
  padding: 0;

  ul {
    margin-left: 14px;
  }

  li {
    position: relative;
    margin: 0;
    padding: 0px 6px;
    border-left: 1px solid rgb(var(--color-base-border));
  }

  li:last-child {
    border-left: none;
  }

  li:before {
    position: relative;
    top: -0.3em;
    height: 1em;
    width: 12px;
    color: white;
    border-bottom: 1px solid rgb(var(--color-base-border));
    content: '';
    display: inline-block;
    left: -6px;
  }

  li:last-child:before {
    border-left: 1px solid rgb(var(--color-base-border));
  }
}
</style>
