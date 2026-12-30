<template>
  <EventDashlet v-if="recurringDates.length">
    <div class="flex min-w-0 flex-col">
      <AppLink :to="to">{{ t('label') }}</AppLink>
      <span class="text-body-small text-fg-2">
        {{ t('description', { count: recurringDates.length + 1 }) }}
      </span>
    </div>
    <template #icon>
      <AppIconCalendar />
    </template>
  </EventDashlet>
</template>

<script setup lang="ts">
const { dates = undefined, start = undefined } = defineProps<{
  dates?: readonly string[]
  start?: string | null
  to: string
}>()

const { t } = useI18n()

const recurringDates = computed(() => getRecurringDates({ dates, start }))
</script>

<i18n lang="yaml">
de:
  label: Weitere Termine
  description: '{count} Termine insgesamt'
en:
  label: More dates
  description: '{count} dates in total'
</i18n>
