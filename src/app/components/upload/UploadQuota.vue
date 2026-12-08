<template>
  <AppCard class="flex flex-col gap-3 p-4">
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-body">
        {{
          t('used', {
            quota: bytesLabel(quotaBytes),
            usage: bytesLabel(usageBytes),
          })
        }}
      </span>
      <span class="text-body-small text-fg-2">
        {{
          t('free', { free: bytesLabel(Math.max(quotaBytes - usageBytes, 0)) })
        }}
      </span>
    </div>
    <div
      :aria-label="t('meter')"
      :aria-valuemax="quotaBytes"
      :aria-valuemin="0"
      :aria-valuenow="usageBytes"
      class="h-2 overflow-hidden rounded-full bg-line"
      role="meter"
    >
      <div
        class="h-full rounded-full"
        :class="isNearlyFull ? 'bg-action-warning' : 'bg-action-primary'"
        :style="{ width: `${percentage}%` }"
      />
    </div>
    <p v-if="isNearlyFull" class="text-caption text-fg-2">
      {{ t('nearlyFull') }}
    </p>
  </AppCard>
</template>

<script setup lang="ts">
const { quotaBytes, usageBytes } = defineProps<{
  quotaBytes: number
  usageBytes: number
}>()

const { t } = useI18n()
const bytesLabel = useUploadBytesLabel()

// computations
const percentage = computed(() =>
  quotaBytes > 0 ? Math.min((usageBytes / quotaBytes) * 100, 100) : 100,
)
const isNearlyFull = computed(() => percentage.value >= 90)
</script>

<i18n lang="yaml">
de:
  free: '{free} frei'
  meter: Belegter Speicherplatz
  nearlyFull: Dein Speicherplatz ist fast voll. Lösche Dateien, die Du nicht mehr brauchst.
  used: '{usage} von {quota} belegt'
en:
  free: '{free} free'
  meter: Used storage
  nearlyFull: Your storage is almost full. Delete files you no longer need.
  used: '{usage} of {quota} used'
</i18n>
