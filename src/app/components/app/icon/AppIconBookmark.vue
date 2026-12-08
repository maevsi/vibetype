<template>
  <AppIcon
    v-slot="attributes"
    class="[&_path]:transition-[fill] [&_path]:duration-200 group-hover/button:[&_path]:fill-current"
    data-motion
  >
    <IHeroiconsBookmark v-bind="attributes" :aria-label="t('ariaLabel')" />
  </AppIcon>
</template>

<script setup lang="ts">
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  ariaLabel: Lesezeichen
en:
  ariaLabel: Bookmark
</i18n>
