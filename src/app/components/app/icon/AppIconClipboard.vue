<template>
  <AppIcon v-slot="attributes" class="motion-safe:group-hover/button:-rotate-6">
    <IHeroiconsClipboard v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Zwischenablage
en:
  ariaLabel: Clipboard
</i18n>
