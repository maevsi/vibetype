<template>
  <div class="flex flex-col gap-3">
    <div :aria-label="t('filter')" class="flex flex-wrap gap-2" role="group">
      <button
        v-for="option in filterOptions"
        :key="option.value"
        :aria-pressed="filter === option.value"
        class="inline-flex h-9 items-center gap-2 rounded-large border border-line bg-surface-raised px-3 text-body-small text-fg-1 transition-colors hover:bg-line aria-pressed:border-action-primary aria-pressed:bg-action-primary aria-pressed:text-on-action-primary"
        type="button"
        @click="filter = option.value"
      >
        {{ option.label }}
        <span class="text-caption">{{ option.count }}</span>
      </button>
    </div>
    <ul
      ref="grid"
      class="grid grid-cols-3 gap-2 rounded-medium"
      :class="{ 'ring-2 ring-action-primary': isOverDropZone }"
    >
      <!-- the tile has its own drop zone, so the drop must not reach the grid's too -->
      <li @drop.stop>
        <AppInputFile
          accept="image/*"
          class="aspect-square h-auto gap-1 rounded-medium p-1"
          multiple
          @select="emit('add', $event)"
        >
          <AppIconPlus aria-hidden="true" class="size-6" />
          <span class="text-caption">{{ addLabel ?? t('add') }}</span>
        </AppInputFile>
      </li>
      <li v-for="upload in uploadsFiltered" :key="upload.rowId">
        <button
          :aria-label="getLabel(upload)"
          :aria-pressed="selection === 'none' ? undefined : isSelected(upload)"
          class="relative block aspect-square w-full overflow-hidden rounded-medium bg-surface-raised text-left ring-action-primary focus-visible:ring-2 disabled:opacity-40 aria-pressed:ring-4"
          :class="{ 'bg-danger-tint': isFailed(upload) }"
          :disabled="selection !== 'none' && isFailed(upload)"
          type="button"
          @click="onClick(upload)"
        >
          <img
            v-if="upload.storageKey"
            alt=""
            class="absolute inset-0 size-full object-cover"
            height="128"
            loading="lazy"
            :src="tusdFilesUrl + upload.storageKey"
            width="128"
          />
          <span
            v-else
            class="absolute inset-0 flex flex-col items-center justify-center gap-1 p-2 text-center text-caption text-fg-1"
          >
            <AppIconStateError aria-hidden="true" class="size-6" />
            {{ t('failed') }}
          </span>
          <span
            v-if="getBadge(upload)"
            class="absolute bottom-1 left-1 max-w-[calc(100%-0.5rem)] truncate rounded-full bg-white px-2 py-1 text-caption text-black"
          >
            {{ getBadge(upload) }}
          </span>
          <span
            v-if="selection !== 'none' && isSelected(upload)"
            class="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-action-primary text-on-action-primary"
          >
            <AppIconCheckCircleSolid aria-hidden="true" class="size-5" />
          </span>
        </button>
      </li>
    </ul>
    <p v-if="!uploads.length" class="text-center text-body-small text-fg-2">
      {{ t('empty') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { useDropZone } from '@vueuse/core'

type UploadFilter = 'all' | 'failed' | 'inUse' | 'unused'

const {
  addLabel = undefined,
  selection = 'none',
  uploads,
} = defineProps<{
  addLabel?: string
  selection?: 'multiple' | 'none' | 'single'
  uploads: readonly UploadListItem[]
}>()

const emit = defineEmits<{
  add: [files: File[]]
  open: [upload: UploadListItem]
}>()

const { t } = useI18n()
const bytesLabel = useUploadBytesLabel()
const tusdFilesUrl = useTusdFilesUrl()
const templateGrid = useTemplateRef('grid')

// data
const filter = ref<UploadFilter>('all')
const selected = defineModel<string[]>('selected', { default: () => [] })

// computations
const filterOptions = computed(() => {
  const options: { label: string; value: UploadFilter }[] = [
    { label: t('filterAll'), value: 'all' },
    { label: t('filterInUse'), value: 'inUse' },
    { label: t('filterUnused'), value: 'unused' },
    { label: t('filterFailed'), value: 'failed' },
  ]

  return options.map((option) => ({
    ...option,
    count: uploads.filter((upload) => matches(upload, option.value)).length,
  }))
})
const uploadsFiltered = computed(() =>
  uploads.filter((upload) => matches(upload, filter.value)),
)

// methods
const getBadge = (upload: UploadListItem) => {
  const [usage] = getUploadUsages(upload)

  return usage?.kind === 'cover'
    ? t('badgeCover', { name: usage.eventName })
    : usage
      ? t('badgeProfilePicture')
      : undefined
}
const getLabel = (upload: UploadListItem) =>
  isFailed(upload)
    ? t('failedLabel', { name: upload.name ?? '' })
    : t('label', {
        name: upload.name ?? t('unnamed'),
        size: bytesLabel(upload.sizeByte),
      })
const isFailed = (upload: UploadListItem) => !upload.storageKey
const isSelected = (upload: UploadListItem) =>
  selected.value.includes(upload.rowId)
const matches = (upload: UploadListItem, value: UploadFilter) =>
  value === 'all' ||
  (value === 'failed'
    ? isFailed(upload)
    : !isFailed(upload) &&
      getUploadUsages(upload).length > 0 === (value === 'inUse'))
const onClick = (upload: UploadListItem) => {
  if (selection === 'none') return emit('open', upload)

  selected.value = isSelected(upload)
    ? selected.value.filter((rowId) => rowId !== upload.rowId)
    : selection === 'single'
      ? [upload.rowId]
      : [...selected.value, upload.rowId]
}

// initialization
const { isOverDropZone } = useDropZone(templateGrid, {
  dataTypes: (types) => types.every((type) => type.startsWith('image/')),
  onDrop: (files) => {
    if (files?.length) emit('add', files)
  },
})
</script>

<i18n lang="yaml">
de:
  add: Dateien hinzufügen
  badgeCover: 'Titelbild: {name}'
  badgeProfilePicture: Profilbild
  empty: Lade Bilder hoch, um sie als Profilbild oder Titelbild zu verwenden.
  failed: Hochladen fehlgeschlagen
  failedLabel: 'Hochladen fehlgeschlagen: {name}'
  filter: Dateien filtern
  filterAll: Alle
  filterFailed: Fehlgeschlagen
  filterInUse: In Benutzung
  filterUnused: Unbenutzt
  label: '{name}, {size}'
  unnamed: Unbenanntes Bild
en:
  add: Add files
  badgeCover: 'Cover: {name}'
  badgeProfilePicture: Profile picture
  empty: Upload images to use them as your profile picture or a cover.
  failed: Upload failed
  failedLabel: 'Upload failed: {name}'
  filter: Filter files
  filterAll: All
  filterFailed: Failed
  filterInUse: In use
  filterUnused: Unused
  label: '{name}, {size}'
  unnamed: Unnamed image
</i18n>
