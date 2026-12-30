<template>
  <EventDashlet v-if="event.url">
    <AppLink class="truncate" is-external :to="event.url">
      {{ event.url }}
    </AppLink>
    <template #description>{{ t('link') }}</template>
    <template #icon>
      <AppIconLink />
    </template>
  </EventDashlet>
</template>

<script setup lang="ts">
import type { EventItemFragment } from '~~/gql/generated/graphql'

const { event } = defineProps<{
  event: Pick<EventItemFragment, 'url' | 'isRemote'>
}>()

const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  link: Webseite
en:
  link: Website
</i18n>
