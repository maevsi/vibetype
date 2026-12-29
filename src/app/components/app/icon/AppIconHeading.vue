<template>
  <AppIcon v-slot="attributes">
    <IHeroiconsH1 v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Überschrift
en:
  ariaLabel: Heading
</i18n>
