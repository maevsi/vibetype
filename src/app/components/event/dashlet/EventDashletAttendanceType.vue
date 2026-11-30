<template>
  <EventDashlet v-if="isInPersonShown || event.isRemote">
    {{
      [
        ...(isInPersonShown ? [t('inPerson')] : []),
        ...(event.isRemote ? [t('remote')] : []),
      ].join(', ')
    }}
    <template #icon>
      <span class="flex gap-2">
        <AppIconMap v-if="isInPersonShown" :title="t('inPerson')" />
        <AppIconWifi v-if="event.isRemote" :title="t('remote')" />
      </span>
    </template>
  </EventDashlet>
</template>

<script setup lang="ts">
import type { EventItemFragment } from '~~/gql/generated/graphql'

const { address = undefined, event } = defineProps<{
  address?: { name?: string | null } | null
  event: Pick<EventItemFragment, 'isInPerson' | 'isRemote'>
}>()

const { t } = useI18n()

// a named address already shows in `EventDashletLocation`, which says more
// than the bare in-person label
const isInPersonShown = computed(() => event.isInPerson && !address?.name)
</script>

<i18n lang="yaml">
de:
  inPerson: vor Ort
  remote: digital
en:
  inPerson: in person
  remote: remote
</i18n>
