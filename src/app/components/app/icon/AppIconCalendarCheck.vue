<template>
  <AppIcon v-slot="attributes">
    <IVibetypeCalendarCheck v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Kalender mit Häkchen
en:
  ariaLabel: Calendar with check mark
</i18n>
