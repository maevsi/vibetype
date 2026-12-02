<template>
  <section
    :aria-labelledby="templateId"
    class="flex flex-col gap-4 rounded-medium bg-surface-raised p-2"
  >
    <div class="flex flex-col gap-1 px-2 pt-2">
      <h2 :id="templateId" class="text-headline">
        {{ t('title') }}
      </h2>
      <p class="text-body-small text-fg-2">
        {{ t('description') }}
      </p>
    </div>
    <div class="grid auto-cols-fr grid-flow-col gap-2">
      <AppButton
        :aria-label="t('create')"
        :to="localePath('event-create')"
        variant="primary"
      >
        {{ t('create') }}
      </AppButton>
      <AppButton
        :aria-label="t('scan')"
        :to="localePath('event-ingest-image')"
        variant="secondary"
      >
        <AppIconCamera />
        {{ t('scan') }}
      </AppButton>
    </div>
  </section>
</template>

<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const templateId = useId()
</script>

<i18n lang="yaml">
de:
  create: Veranstaltung erstellen
  description: Plane Deine eigene Veranstaltung oder schick uns eine, die Du auf einem Plakat entdeckt hast.
  scan: Plakat scannen
  title: Du veranstaltest etwas?
en:
  create: Create event
  description: Plan your own event, or send us one you spotted on a poster.
  scan: Scan a poster
  title: Hosting something?
</i18n>
