<template>
  <AppIcon v-slot="attributes">
    <IVibetypeAlignLeft v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Linksbündig ausrichten
en:
  ariaLabel: Align left
</i18n>
