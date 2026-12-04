<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>
      {{ title }}
      <template #actions>
        <AppButton
          :aria-label="isSelecting ? t('done') : t('select')"
          size="none"
          variant="tertiary"
          @click="toggleSelecting"
        >
          <span class="text-body">{{
            isSelecting ? t('done') : t('select')
          }}</span>
        </AppButton>
      </template>
    </LayoutTopBar>
    <LayoutPage>
      <Loader
        :api
        :error-pg-ids="{
          postgres53100: t('postgres53100'),
        }"
      >
        <div class="flex flex-col gap-4">
          <UploadQuota
            v-if="
              uploadData.accountUploadQuotaBytes.value !== undefined &&
              uploadData.accountUploadUsageBytes.value !== undefined
            "
            :quota-bytes="uploadData.accountUploadQuotaBytes.value"
            :usage-bytes="uploadData.accountUploadUsageBytes.value"
          />
          <UploadQueue
            v-if="queue.items.value.length"
            :done-count="queue.doneCount.value"
            :items="queue.items.value"
            @cancel-all="queue.cancelAll"
            @hide="queue.remove"
            @retry="queue.retry"
            @stop="queue.cancel"
          />
          <UploadGrid
            v-model:selected="selected"
            :selection="isSelecting ? 'multiple' : 'none'"
            :uploads="uploadsVisible"
            @add="queue.add"
            @open="onOpen"
          />
          <AppButton
            v-if="uploadData.hasNextPage.value"
            :aria-label="t('globalShowMore')"
            :loading="uploadData.isFetching.value"
            variant="secondary"
            @click="uploadData.loadMore"
          >
            {{ t('globalShowMore') }}
          </AppButton>
        </div>
      </Loader>
      <template v-if="isSelecting && selected.length" #bottom>
        <div class="flex w-full items-center justify-between gap-3">
          <span class="text-body">
            {{ t('selected', { count: selected.length }, selected.length) }}
          </span>
          <AppButton
            :aria-label="t('delete')"
            size="small"
            variant="primary-critical"
            @click="onDeleteOpen(selectedUploads)"
          >
            {{ t('delete') }}
          </AppButton>
        </div>
      </template>
    </LayoutPage>
    <UploadDetailDrawer
      v-if="detailUpload"
      v-model:open="isDetailOpen"
      :upload="detailUpload"
      @changed="uploadData.refetch"
      @delete="onDeleteOpen([detailUpload])"
    />
    <UploadDeleteDrawer
      v-model:open="isDeleteOpen"
      :uploads="uploadsToDelete"
      @success="onDeleteSuccess"
    />
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()

// validation
await useSignInRequired()

// data
const detailRowId = ref<string>()
const isDeleteOpen = ref(false)
const isDetailOpen = ref(false)
const isSelecting = ref(false)
const selected = ref<string[]>([])
const title = t('title')
const uploadsToDelete = ref<readonly UploadListItem[]>([])

// api data
const uploadData = useUploadData()
const api = await useApiData(uploadData.queries)
const queue = useUploadQueue({
  getBytesRemaining: () =>
    uploadData.accountUploadQuotaBytes.value === undefined ||
    uploadData.accountUploadUsageBytes.value === undefined
      ? undefined
      : uploadData.accountUploadQuotaBytes.value -
        uploadData.accountUploadUsageBytes.value,
  refetch: uploadData.refetch,
})

// computations
const detailUpload = computed(() =>
  uploadData.uploads.value.find((upload) => upload.rowId === detailRowId.value),
)
const selectedUploads = computed(() =>
  uploadData.uploads.value.filter((upload) =>
    selected.value.includes(upload.rowId),
  ),
)
const uploadsVisible = computed(() =>
  uploadData.uploads.value.filter(
    (upload) => !queue.pendingRowIds.value.includes(upload.rowId),
  ),
)

// methods
const onDeleteOpen = (uploads: readonly UploadListItem[]) => {
  uploadsToDelete.value = uploads
  isDeleteOpen.value = true
}
const onDeleteSuccess = () => {
  isDetailOpen.value = false
  selected.value = []
  isSelecting.value = false
}
const onOpen = (upload: UploadListItem) => {
  detailRowId.value = upload.rowId
  isDetailOpen.value = true
}
const toggleSelecting = () => {
  isSelecting.value = !isSelecting.value
  selected.value = []
}

// initialization
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  delete: Löschen
  done: Fertig
  postgres53100: Dein Speicherplatz ist voll. Lösche Dateien, die Du nicht mehr brauchst, um Platz zu schaffen.
  select: Auswählen
  selected: Eine Datei ausgewählt | '{count} Dateien ausgewählt'
  title: Dateien
en:
  delete: Delete
  done: Done
  postgres53100: Your storage is full. Delete files you no longer need to free up space.
  select: Select
  selected: One file selected | '{count} files selected'
  title: Files
</i18n>
