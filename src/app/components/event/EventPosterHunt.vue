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
        v-if="isCameraAvailable"
        :aria-label="t('photo')"
        class="h-15 flex-col justify-center gap-1 rounded-medium p-2 text-caption"
        size="none"
        @click="pickFromCamera"
      >
        <AppIconCamera />
        {{ t('photo') }}
      </AppButton>
      <AppButton
        :aria-label="t('image')"
        class="h-15 flex-col justify-center gap-1 rounded-medium bg-surface p-2 text-caption text-fg-1"
        size="none"
        variant="ghost"
        @click="pickFromLibrary"
      >
        <AppIconArrowUpTray />
        {{ t('image') }}
      </AppButton>
      <AppButton
        :aria-label="t('link')"
        class="h-15 flex-col justify-center gap-1 rounded-medium bg-surface p-2 text-caption text-fg-1"
        size="none"
        :to="localePath('event-ingest-url')"
        variant="ghost"
      >
        <AppIconLink />
        {{ t('link') }}
      </AppButton>
    </div>
  </section>
</template>

<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const posterPicked = usePosterPicked()
const { isCameraAvailable, pickFromCamera, pickFromLibrary } = usePosterPicker(
  async (file, { isCaptured }) => {
    posterPicked.value = { file, isCaptured }
    await navigateTo(localePath('event-ingest-image'))
  },
)
const templateId = useId()
</script>

<i18n lang="yaml">
de:
  description: Du hast eine Veranstaltung außerhalb von @.upper:{'globalSiteName'} entdeckt? Schick sie uns und sammle Punkte.
  image: Bild hochladen
  link: Link angeben
  photo: Foto aufnehmen
  title: Plakatjagd
en:
  description: Spotted an event outside of @.upper:{'globalSiteName'}? Send it to us and earn points.
  image: Upload image
  link: Provide link
  photo: Take photo
  title: Poster hunting
</i18n>
