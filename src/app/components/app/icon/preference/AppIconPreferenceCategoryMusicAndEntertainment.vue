<template>
  <AppIconPreference v-slot="attributes">
    <img
      v-bind="attributes"
      :alt="t('ariaLabel')"
      height="128"
      src="/assets/static/pictures/category-music-and-entertainment.webp"
      width="128"
    />
  </AppIconPreference>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Gitarre
en:
  ariaLabel: Guitar
</i18n>
