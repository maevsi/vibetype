<template>
  <AppIcon
    v-slot="attributes"
    class="motion-safe:group-hover/button:translate-x-0.5 motion-safe:group-hover/button:-translate-y-0.5"
    data-motion
  >
    <IHeroiconsArrowUpOnSquare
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
  ariaLabel: Pfeil von unten nach rechts
en:
  ariaLabel: Arrow from bottom to right
</i18n>
