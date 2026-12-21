<template>
  <EventDashlet v-if="event.start">
    <EventTime :datetime="event.start" :time-zone="event.timeZone" />
    <slot />
    <template #description>
      <AppTime class="block" :datetime="event.start" relative />
      <i18n-t
        v-if="isViewerTimeShown"
        class="block"
        keypath="startViewer"
        tag="span"
      >
        <template #date>
          <AppTime
            :datetime="event.start"
            :options="{
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: timeZoneViewer,
            }"
          />
        </template>
      </i18n-t>
    </template>
    <template #icon>
      <AppIconCalendar />
    </template>
  </EventDashlet>
</template>

<script setup lang="ts">
const { event } = defineProps<{
  event: {
    start: string
    timeZone: string
  }
}>()

useI18n()
const timeZoneViewer = useTimeZoneHydrated()
const isViewerTimeShown = computed(
  () =>
    !hasSameUtcOffset(
      event.timeZone,
      timeZoneViewer.value,
      new Date(event.start),
    ),
)
</script>

<i18n lang="yaml">
de:
  startViewer: '{date} Deiner Zeit'
en:
  startViewer: '{date} your time'
</i18n>
