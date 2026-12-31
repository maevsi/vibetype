<template>
  <EventDashlet v-if="recurringDates.length">
    <div class="flex min-w-0 flex-col gap-0.5">
      <span class="text-body-small text-fg-2">{{ t('label') }}</span>
      <ul class="flex flex-col gap-0.5">
        <li v-for="date in recurringDates" :key="date">
          <EventTime
            :datetime="date"
            :options="{ dateStyle: 'medium', timeStyle: 'short' }"
            :time-zone="timeZone"
          />
        </li>
      </ul>
    </div>
    <template #icon>
      <AppIconCalendar :title="t('label')" />
    </template>
  </EventDashlet>
</template>

<script setup lang="ts">
const {
  dates = undefined,
  start = undefined,
  timeZone,
} = defineProps<{
  dates?: readonly string[]
  start?: string | null
  timeZone: string
}>()

const { t } = useI18n()

// computations
const recurringDates = computed(() => getRecurringDates({ dates, start }))
</script>

<i18n lang="yaml">
de:
  label: Weitere Termine
en:
  label: More dates
</i18n>
