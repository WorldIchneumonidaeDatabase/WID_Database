<template>
  <div class="wid-home bg-base-background">
    <PageHeader
      eyebrow="News feed"
      title="Follow WID news"
      subtitle="Get new WID posts automatically in your feed reader: no account, no e-mail, no tracking."
    />

    <section class="container mx-auto px-4 py-10 sm:py-12 max-w-4xl">
      <div class="rounded-2xl bg-base-foreground ring-1 ring-base-border/40 shadow-xl shadow-black/5 p-6 sm:p-8">
        <h2 class="text-lg font-bold">1. Copy the feed address</h2>
        <div class="mt-3 flex flex-wrap items-center gap-3">
          <code class="rounded-lg bg-base-muted/40 px-3 py-2 text-sm break-all">{{ feedUrl }}</code>
          <button
            type="button"
            class="rounded-lg px-4 py-2 text-sm font-semibold text-white bg-primary-color hover:opacity-90"
            @click="copy"
          >
            {{ copied ? 'Copied ✓' : 'Copy address' }}
          </button>
        </div>

        <h2 class="mt-8 text-lg font-bold">2. Paste it into your feed reader</h2>
        <p class="mt-2 text-base-content/75 leading-relaxed">
          In your reader choose <em>Add feed</em> or <em>Subscribe</em> and paste the address. New posts from WID will
          then appear there by themselves.
        </p>
        <ul class="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
          <li
            v-for="r in readers"
            :key="r.name"
            class="rounded-xl ring-1 ring-base-border/50 p-4"
          >
            <span class="font-semibold">{{ r.name }}</span>
            <span class="block mt-1 text-base-content/65">{{ r.how }}</span>
          </li>
        </ul>

        <h2 class="mt-8 text-lg font-bold">What is RSS?</h2>
        <p class="mt-2 text-base-content/75 leading-relaxed">
          RSS is an open standard that websites use to publish a list of their latest posts. A feed reader checks the
          list for you and shows anything new, much like a journal's table-of-contents alert. Your reader only fetches
          the feed: WID does not see who follows it.
        </p>
      </div>

      <RouterLink
        to="/news"
        class="mt-6 inline-block text-sm font-semibold text-primary-color dark:text-secondary-color"
        >← Back to news</RouterLink
      >
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PageHeader from './components/Home/PageHeader.vue'

const { project_url = 'https://worldichneumonidae.com' } = __APP_ENV__
const feedUrl = String(project_url).replace(/\/$/, '') + '/news.xml'
const copied = ref(false)

const readers = [
  { name: 'Zotero', how: 'New Collection menu (folder icon) → New Feed → From URL.' },
  { name: 'Thunderbird', how: 'Account Settings → Add Feed Account, then Manage Subscriptions → Add.' },
  { name: 'Feedly or Inoreader', how: 'Paste the address in the search or “Follow” box and press Follow.' },
  { name: 'Outlook (desktop)', how: 'Right-click the RSS Feeds folder → Add a New RSS Feed.' }
]

function copy() {
  navigator.clipboard?.writeText(feedUrl).then(() => {
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  })
}
</script>
