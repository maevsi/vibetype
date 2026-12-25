<template>
  <AppDrawer
    v-model="isOpen"
    class="sm:max-w-lg"
    direction="right"
    @close="onClose"
  >
    <div class="flex flex-col gap-4 pb-2">
      <p class="text-body-small text-fg-2">{{ hint ?? t('hint') }}</p>
      <AppAlert v-if="errors.length" variant="error">
        {{ getCombinedErrorMessages(errors)[0] }}
      </AppAlert>
      <AppAlert v-if="errorMessage" variant="error">
        {{ errorMessage }}
      </AppAlert>
      <UploadQueue
        v-if="queue.items.value.length"
        :done-count="queue.doneCount.value"
        :items="queue.items.value"
        @cancel-all="queue.cancelAll"
        @hide="queue.remove"
        @retry="queue.retry"
        @stop="queue.cancel"
      />
      <AppLoaderPlaceholder v-if="isFetching && !uploads.length" />
      <UploadGrid
        v-else
        v-model:selected="selected"
        :add-label="t('upload')"
        selection="single"
        :uploads="uploadsVisible"
        @add="onAdd"
      />
      <AppButton
        v-if="hasNextPage"
        :aria-label="t('globalShowMore')"
        :loading="isFetching"
        variant="secondary"
        @click="loadMore"
      >
        {{ t('globalShowMore') }}
      </AppButton>
    </div>
    <template #title>{{ title ?? t('title') }}</template>
    <template #footer>
      <AppButton
        :aria-label="t('continue')"
        :disabled="!selectedUpload"
        :loading="isPreparing"
        @click="onContinue"
      >
        {{ t('continue') }}
        <template #prefix><AppIconCheckCircleSolid /></template>
      </AppButton>
    </template>
  </AppDrawer>
  <UploadCropDrawer
    v-model:open="isCropOpen"
    :aspect-ratio
    :src="cropSrc"
    @crop="onCrop"
  />
</template>

<script setup lang="ts">
const {
  aspectRatio = undefined,
  hint = undefined,
  title = undefined,
} = defineProps<{
  aspectRatio?: number
  hint?: string
  title?: string
}>()

const emit = defineEmits<{
  select: [upload: { rowId: string; storageKey: string }]
}>()

const { t } = useI18n()

// data
const ASPECT_RATIO_TOLERANCE = 0.01
const cropName = ref('')
const cropSrc = ref<string>()
const errorMessage = ref<string>()
const isAwaitingUpload = ref(false)
const isCropOpen = ref(false)
const isOpen = defineModel<boolean>({ default: false })
const isPreparing = ref(false)
const selected = ref<string[]>([])

// api data
const {
  accountUploadQuotaBytes,
  accountUploadUsageBytes,
  errors,
  hasNextPage,
  isFetching,
  loadMore,
  refetch,
  uploads,
} = useUploadData({ isPaused: () => !isOpen.value })
const queue = useUploadQueue({
  getBytesRemaining: () =>
    accountUploadQuotaBytes.value === undefined ||
    accountUploadUsageBytes.value === undefined
      ? undefined
      : accountUploadQuotaBytes.value - accountUploadUsageBytes.value,
  onUploaded: (uploadRowId) => {
    if (!isAwaitingUpload.value) return

    const upload = uploads.value.find((item) => item.rowId === uploadRowId)

    if (!upload?.storageKey) return

    isAwaitingUpload.value = false
    emit('select', { rowId: upload.rowId, storageKey: upload.storageKey })
    isOpen.value = false
  },
  refetch,
})

// computations
const selectedUpload = computed(() =>
  uploads.value.find((upload) => upload.rowId === selected.value[0]),
)
const uploadsVisible = computed(() =>
  uploads.value.filter(
    (upload) => !queue.pendingRowIds.value.includes(upload.rowId),
  ),
)

// methods
const cropOpen = (src: string, name: string) => {
  if (cropSrc.value) URL.revokeObjectURL(cropSrc.value)

  cropName.value = name
  cropSrc.value = src
  isCropOpen.value = true
}
// an image that already has the aspect ratio needs no crop
const getIsAspectRatioMatching = async (blob: Blob) => {
  if (aspectRatio === undefined) return true

  const bitmap = await createImageBitmap(blob, {
    imageOrientation: 'from-image',
  }).catch(() => undefined)

  if (!bitmap) return false

  const isMatching =
    Math.abs(bitmap.width / bitmap.height - aspectRatio) <
    ASPECT_RATIO_TOLERANCE

  bitmap.close()

  return isMatching
}
const onAdd = async (files: File[]) => {
  errorMessage.value = undefined

  const [file] = files

  if (!file) return

  if (aspectRatio === undefined) {
    queue.add(files)
  } else if (await getIsAspectRatioMatching(file)) {
    isAwaitingUpload.value = true
    queue.add([file])
  } else {
    cropOpen(URL.createObjectURL(file), file.name)
  }
}
const onClose = () => {
  selected.value = []
  isAwaitingUpload.value = false
  errorMessage.value = undefined

  if (cropSrc.value) URL.revokeObjectURL(cropSrc.value)

  cropSrc.value = undefined
}
const onContinue = async () => {
  const upload = selectedUpload.value

  if (!upload?.storageKey) return

  errorMessage.value = undefined

  if (aspectRatio === undefined) {
    emit('select', { rowId: upload.rowId, storageKey: upload.storageKey })
    isOpen.value = false
    return
  }

  // the cropper reads the pixels, which needs the image as a local copy
  isPreparing.value = true

  try {
    // same-origin, so reading the pixels needs no cross-origin permission from the file storage
    const response = await fetch(`/api/service/tusd/files/${upload.storageKey}`)

    if (!response.ok) throw new Error(response.statusText)

    const blob = await response.blob()

    if (await getIsAspectRatioMatching(blob)) {
      emit('select', { rowId: upload.rowId, storageKey: upload.storageKey })
      isOpen.value = false
      return
    }

    cropOpen(URL.createObjectURL(blob), upload.name ?? upload.rowId)
  } catch (error) {
    console.error(error)
    errorMessage.value = t('errorLoad')
  } finally {
    isPreparing.value = false
  }
}
const onCrop = (blob: Blob) => {
  isAwaitingUpload.value = true
  queue.add([new File([blob], cropName.value, { type: blob.type })])
}
</script>

<i18n lang="yaml">
de:
  continue: Weiter
  errorLoad: Das Bild konnte nicht geladen werden. Prüfe Deine Verbindung und versuche es erneut.
  hint: Wähle eine Datei aus oder lade eine neue hoch.
  title: Datei auswählen
  upload: Hochladen
en:
  continue: Continue
  errorLoad: The image couldn't be loaded. Check your connection and try again.
  hint: Choose a file or upload a new one.
  title: Choose a file
  upload: Upload
</i18n>
