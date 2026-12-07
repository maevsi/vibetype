<template>
  <AppIcon v-slot="attributes">
    <IHeroiconsAdjustmentsHorizontal
      v-bind="attributes"
      :aria-label="t('ariaLabel')"
    />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Filter
en:
  ariaLabel: Filters
</i18n>
