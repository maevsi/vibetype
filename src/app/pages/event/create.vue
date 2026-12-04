<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>{{ title }}</LayoutTopBar>
    <LayoutPage>
      <FormEvent :key="importCount" :event="eventImported" />
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
import { getLocalTimeZone } from '@internationalized/date'

const { t } = useI18n()
const alertError = useAlertError()

// data
const eventImported = useState<EventImported>(STATE_KEY_EVENT_IMPORTED)
// the form copies its event into its fields only when created, so each import needs a new one
const importCount = ref(0)
const title = t('title')

// initialization
useHeadDefault({ title })

// signing in or registering leaves this page, so what a visitor entered before comes back from the device; an import is newer and wins
onMounted(() => {
  const draftValues = getEventDraftStored()

  if (!draftValues) {
    // an expired or malformed draft is of no use to anyone
    removeEventDraftStored()
    return
  }

  if (eventImported.value) return

  eventImported.value = getEventDraftImported(draftValues)
  importCount.value += 1
  toast.info(t('draftRestored'))
})

// the manifest's `file_handlers` open calendar files here through the import page
onMounted(() => {
  window.launchQueue?.setConsumer(async ({ files: [fileHandle] }) => {
    if (!fileHandle) return

    const file = await fileHandle.getFile()
    const { parseIcsEvent } = await import('#shared/utils/ical') // keeps the parser out of the page's bundle
    const event = parseIcsEvent({
      ics: await file.text(),
      timeZone: getLocalTimeZone(),
    })

    if (!event) {
      alertError({ messageI18n: t('importFailed') })
      return
    }

    eventImported.value = await getEventImported({
      description: event.description,
      end: event.end,
      isInPerson: event.isInPerson,
      locationName: event.locationName,
      name: event.name ?? '',
      start: event.start,
      url: event.url,
    })
    importCount.value += 1
  })
})
// the form keeps what it holds on the device while signed out, so a later visit restores it from there
onBeforeUnmount(() => {
  eventImported.value = undefined
})
</script>

<i18n lang="yaml">
de:
  draftRestored: Wir haben Deinen Veranstaltungsentwurf wiederhergestellt.
  importFailed: Die Datei enthält keine Veranstaltung.
  title: Veranstaltung erstellen
en:
  draftRestored: We restored your event draft.
  importFailed: The file contains no event.
  title: Create event
</i18n>
