<template>
  <AppIcon v-slot="attributes">
    <IHeroiconsBolt v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Blitz
en:
  ariaLabel: Lightning bolt
</i18n>
