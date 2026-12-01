<template>
  <AppIcon v-slot="attributes">
    <IHeroiconsSparkles v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Funkeln
en:
  ariaLabel: Sparkles
</i18n>
