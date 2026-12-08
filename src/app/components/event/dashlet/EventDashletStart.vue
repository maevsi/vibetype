<template>
  <EventDashlet v-if="event.start">
    <div class="flex flex-col">
      <i18n-t keypath="startFull" tag="span">
        <template #date>
          <EventTime :datetime="event.start" :time-zone="event.timeZone" />
        </template>
        <template #relative>
          <AppTime :datetime="event.start" relative />
        </template>
      </i18n-t>
      <i18n-t
        v-if="isViewerTimeShown"
        class="text-body-small text-fg-3"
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
    </div>
    <slot />
    <template #icon>
      <AppIconCalendar :title="t('start')" />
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

const { t } = useI18n()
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
  start: Beginn
  startFull: '{date} ({relative})'
  startViewer: '{date} Deiner Zeit'
en:
  start: start
  startFull: '{date} ({relative})'
  startViewer: '{date} your time'
</i18n>
