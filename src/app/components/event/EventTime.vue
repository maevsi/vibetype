<template>
  <span>
    <AppTime :datetime :options="{ ...options, timeZone }" />
    <template v-if="timeZoneName">{{ ' ' + timeZoneName }}</template>
  </span>
</template>

<script setup lang="ts">
import type { NuxtTimeProps } from '#app'

// shows the event's wall-clock time, and its time zone's name only when the viewer's offset differs
const {
  datetime,
  options = { dateStyle: 'medium', timeStyle: 'short' },
  timeZone,
} = defineProps<{
  datetime: string
  options?: Omit<NuxtTimeProps, 'datetime' | 'timeZone'>
  timeZone: string
}>()

const { locale } = useI18n()
const timeZoneViewer = useTimeZoneHydrated()

const timeZoneName = computed(() =>
  hasSameUtcOffset(timeZone, timeZoneViewer.value, new Date(datetime))
    ? undefined
    : Intl.DateTimeFormat(locale.value, { timeZone, timeZoneName: 'short' })
        .formatToParts(new Date(datetime))
        .find((part) => part.type === 'timeZoneName')?.value,
)
</script>
