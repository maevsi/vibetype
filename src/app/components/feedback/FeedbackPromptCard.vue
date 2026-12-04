<template>
  <section
    :aria-labelledby="templateIdTitle"
    class="flex flex-col gap-4 rounded-medium bg-surface-raised p-2"
  >
    <div class="flex flex-col gap-1 px-2 pt-2">
      <h2 :id="templateIdTitle" class="text-headline">
        {{ t('title') }}
      </h2>
      <p class="text-body-small text-fg-2">
        {{ t('description') }}
      </p>
    </div>
    <AppButton
      :aria-label="t('action')"
      class="bg-surface text-fg-1"
      variant="ghost"
      @click="isDrawerOpen = true"
    >
      {{ t('action') }}
    </AppButton>
    <FeedbackDrawer v-model="isDrawerOpen" />
  </section>
</template>

<script setup lang="ts">
const { t } = useI18n()
const isDrawerOpen = ref(false)
const templateIdTitle = useId()
</script>

<i18n lang="yaml">
de:
  action: Feedback geben
  description: Fehlt Dir etwas oder hast Du einen Fehler gefunden? Wir lesen jede Nachricht.
  title: Gestalte @.upper:{'globalSiteName'} mit
en:
  action: Give feedback
  description: Missing something or found a bug? We read every message.
  title: Help shape @.upper:{'globalSiteName'}
</i18n>
