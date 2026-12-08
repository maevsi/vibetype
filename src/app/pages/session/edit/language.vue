<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>{{ title }}</LayoutTopBar>
    <LayoutPage>
      <SettingsChoiceLanguage />
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()
const title = t('title')
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  title: Sprache
en:
  title: Language
</i18n>
