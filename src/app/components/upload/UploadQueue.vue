<template>
  <AppCard class="flex flex-col gap-3 p-4">
    <div class="flex items-center justify-between gap-2">
      <span aria-live="polite" class="text-body">{{ title }}</span>
      <AppButton
        :aria-label="t('cancelAll')"
        size="none"
        variant="tertiary"
        @click="emit('cancelAll')"
      >
        <span class="text-body-small">{{ t('cancelAll') }}</span>
      </AppButton>
    </div>
    <ul class="flex flex-col gap-3">
      <li v-for="item in items" :key="item.id" class="flex items-center gap-3">
        <img
          alt=""
          class="size-10 shrink-0 rounded-small bg-line object-cover"
          :src="item.previewUrl"
        />
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <span class="truncate text-body-small">{{ item.name }}</span>
          <span
            class="text-caption"
            :class="item.status === 'failed' ? 'text-error' : 'text-fg-2'"
          >
            {{ getStatus(item) }}
          </span>
          <div
            v-if="item.status === 'uploading'"
            :aria-label="item.name"
            :aria-valuemax="100"
            :aria-valuemin="0"
            :aria-valuenow="item.progress"
            class="h-1 overflow-hidden rounded-full bg-line"
            role="progressbar"
          >
            <div
              class="h-full rounded-full bg-action-primary transition-all"
              :style="{ width: `${item.progress}%` }"
            />
          </div>
        </div>
        <template v-if="item.status === 'failed'">
          <AppButton
            :aria-label="t('retry')"
            class="size-8 justify-center"
            size="none"
            variant="ghost"
            @click="emit('retry', item.id)"
          >
            <AppIconArrowRotateRight />
          </AppButton>
          <AppButton
            :aria-label="t('hide')"
            class="size-8 justify-center"
            size="none"
            variant="ghost"
            @click="emit('hide', item.id)"
          >
            <AppIconClose />
          </AppButton>
        </template>
        <AppButton
          v-else
          :aria-label="t('stop')"
          class="size-8 justify-center"
          size="none"
          variant="ghost"
          @click="emit('stop', item.id)"
        >
          <AppIconXCircle />
        </AppButton>
      </li>
    </ul>
  </AppCard>
</template>

<script setup lang="ts">
const { doneCount, items } = defineProps<{
  doneCount: number
  items: readonly UploadQueueItem[]
}>()

const emit = defineEmits<{
  cancelAll: []
  hide: [id: string]
  retry: [id: string]
  stop: [id: string]
}>()

const { t } = useI18n()

// computations
const title = computed(() =>
  t('title', {
    current: Math.min(doneCount + 1, doneCount + items.length),
    total: doneCount + items.length,
  }),
)

// methods
const getError = (code?: UploadQueueErrorCode) => {
  switch (code) {
    case 'decode':
      return t('errorDecode')
    case 'moderated':
      return t('errorModerated')
    case 'quota':
      return t('errorQuota')
    case 'size':
      return t('errorSize')
    case 'type':
      return t('errorType')
    default:
      return t('errorUpload')
  }
}
const getStatus = (item: UploadQueueItem) =>
  item.status === 'failed'
    ? getError(item.error)
    : item.status === 'uploading'
      ? t('uploading', { progress: item.progress })
      : item.status === 'preparing'
        ? t('preparing')
        : t('waiting')
</script>

<i18n lang="yaml">
de:
  cancelAll: Alle abbrechen
  errorDecode: Dieses Bild kann nicht gelesen werden.
  errorModerated: Wir möchten, dass sich alle willkommen fühlen, deshalb können wir dieses Bild nicht verwenden.
  errorQuota: Dafür ist nicht genug Speicherplatz frei.
  errorSize: Diese Datei ist zu groß.
  errorType: Das ist kein unterstütztes Bild.
  errorUpload: Das Hochladen ist fehlgeschlagen.
  hide: Ausblenden
  preparing: Wird vorbereitet
  retry: Erneut versuchen
  stop: Hochladen abbrechen
  title: Lädt hoch, {current} von {total}
  uploading: '{progress} %'
  waiting: Wartet
en:
  cancelAll: Cancel all
  errorDecode: This image can't be read.
  errorModerated: We want everyone to feel welcome, so we can't use this image.
  errorQuota: There isn't enough free storage for this.
  errorSize: This file is too large.
  errorType: This isn't a supported image.
  errorUpload: The upload failed.
  hide: Hide
  preparing: Preparing
  retry: Try again
  stop: Cancel upload
  title: Uploading {current} of {total}
  uploading: '{progress}%'
  waiting: Waiting
</i18n>
