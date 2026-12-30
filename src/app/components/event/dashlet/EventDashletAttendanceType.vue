<template>
  <EventDashlet v-if="isInPersonShown || event.isRemote">
    {{
      [
        ...(isInPersonShown ? [t('inPerson')] : []),
        ...(event.isRemote ? [t('remote')] : []),
      ].join(' · ')
    }}
    <template #description>{{ t('attendance') }}</template>
    <!-- one icon keeps the fact in line with the others -->
    <template #icon>
      <AppIconMap v-if="isInPersonShown" />
      <AppIconWifi v-else />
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

// a named address already shows in `EventLocation`, which says more
// than the bare in-person label
const isInPersonShown = computed(() => event.isInPerson && !address?.name)
</script>

<i18n lang="yaml">
de:
  attendance: Teilnahme
  inPerson: Vor Ort
  remote: Digital
en:
  attendance: Attendance
  inPerson: In person
  remote: Remote
</i18n>
