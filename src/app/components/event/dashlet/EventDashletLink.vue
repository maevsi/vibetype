<template>
  <EventDashlet v-if="sourceUrls.length">
    <AppLink v-if="singleUrl" class="line-clamp-2" is-external :to="singleUrl">
      {{ singleUrl }}
    </AppLink>
    <ul v-else class="flex min-w-0 flex-col gap-1">
      <li v-for="url in sourceUrls" :key="url" class="min-w-0">
        <AppLink
          class="line-clamp-2 break-all"
          is-external
          :title="url"
          :to="url"
        >
          {{ url }}
        </AppLink>
      </li>
    </ul>
    <template #icon>
      <AppIconLink />
    </template>
  </EventDashlet>
</template>

<script setup lang="ts">
import type { EventItemFragment } from '~~/gql/generated/graphql'

const { event = undefined, urls = undefined } = defineProps<{
  event?: Pick<EventItemFragment, 'url' | 'isRemote'>
  urls?: readonly string[]
}>()

// computations
const sourceUrls = computed(() =>
  getReccoomUniqueUrls({
    fallbackUrl: event?.url,
    urls,
  }),
)
const singleUrl = computed(() =>
  sourceUrls.value.length === 1 ? sourceUrls.value[0] : undefined,
)
</script>
