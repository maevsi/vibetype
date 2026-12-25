<template>
  <AppConfirmDeleteDrawer
    v-model:open="isOpen"
    :cancel-label="t('keep', uploads.length)"
    :confirm-label="t('delete')"
    :error
    :is-pending
    :title="t('title', { count: uploads.length }, uploads.length)"
    @confirm="onConfirm"
    @restart="restart"
  >
    <div class="flex flex-col gap-3">
      <p>{{ t('frees', { size: bytesLabel(sizeByteTotal) }) }}</p>
      <ul class="flex flex-col gap-2 rounded-medium bg-warning-tint p-3">
        <li
          v-for="upload in uploads"
          :key="upload.rowId"
          class="flex flex-col gap-1"
        >
          <span class="truncate text-body-small text-fg-1">
            {{ upload.name ?? t('unnamed') }}
          </span>
          <span
            v-for="usage in getUploadUsages(upload)"
            :key="usage.kind === 'cover' ? usage.eventSlug : usage.kind"
            class="text-caption text-fg-2"
          >
            {{
              usage.kind === 'cover'
                ? t('usageCover', { name: usage.eventName })
                : t('usageProfilePicture')
            }}
          </span>
        </li>
      </ul>
      <p class="text-body-small">{{ t('irreversible', uploads.length) }}</p>
    </div>
  </AppConfirmDeleteDrawer>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'

const { uploads } = defineProps<{
  uploads: readonly UploadListItem[]
}>()

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const bytesLabel = useUploadBytesLabel()

// data
const isOpen = defineModel<boolean>('open', { default: false })

// api data
const deleteUploadByRowIdMutation = useMutation(
  graphql(`
    mutation DeleteUploadByRowId($input: DeleteUploadByRowIdInput!) {
      deleteUploadByRowId(input: $input) {
        clientMutationId
      }
    }
  `),
)
const { confirm, error, restart } = useMutationConfirmation()

// computations
const isPending = computed(() => deleteUploadByRowIdMutation.fetching.value)
const sizeByteTotal = computed(() =>
  uploads.reduce((p, c) => p + Number(c.sizeByte), 0),
)

// methods
const onConfirm = async () => {
  const results = await Promise.all(
    uploads.map((upload) =>
      deleteUploadByRowIdMutation.executeMutation({
        input: { rowId: upload.rowId },
      }),
    ),
  )
  const result = await confirm(
    Promise.resolve(
      results.find((resultLocal) => !getResultData(resultLocal)) ?? results[0]!,
    ),
  )

  if (!result) return

  isOpen.value = false
  emit('success')
}
</script>

<i18n lang="yaml">
de:
  delete: Löschen
  frees: Dadurch werden {size} frei.
  irreversible: Eine gelöschte Datei kann nicht wiederhergestellt werden. | Gelöschte Dateien können nicht wiederhergestellt werden.
  keep: Nein, behalten | Nein, behalten
  title: Diese Datei löschen? | {count} Dateien löschen?
  unnamed: Unbenanntes Bild
  usageCover: 'Titelbild von {name}'
  usageProfilePicture: Profilbild
en:
  delete: Delete
  frees: This frees {size}.
  irreversible: A deleted file can't be restored. | Deleted files can't be restored.
  keep: No, keep it | No, keep them
  title: Delete this file? | Delete {count} files?
  unnamed: Unnamed image
  usageCover: 'Cover of {name}'
  usageProfilePicture: Profile picture
</i18n>
