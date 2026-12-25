<template>
  <AppDrawer v-model="isOpen" @close="zoom = ZOOM_MINIMUM">
    <div class="flex flex-col gap-3">
      <Cropper
        ref="cropper"
        class="h-[50dvh]"
        data-vaul-no-drag
        :default-size="({ imageSize }: { imageSize: Size }) => imageSize"
        :init-stretcher
        :src
        :stencil-props="{ aspectRatio }"
      />
      <label class="flex items-center gap-3 text-body-small">
        {{ t('zoom') }}
        <input
          v-model.number="zoom"
          class="flex-1 accent-action-primary"
          :max="ZOOM_MAXIMUM"
          :min="ZOOM_MINIMUM"
          step="0.05"
          type="range"
        />
      </label>
      <p class="text-caption text-fg-2">{{ t('note') }}</p>
    </div>
    <template #title>
      {{ aspectRatio === 1 ? t('titleSquare') : t('title') }}
    </template>
    <template #footer>
      <AppButton :aria-label="t('crop')" :loading="isCropping" @click="onCrop">
        {{ t('crop') }}
      </AppButton>
    </template>
  </AppDrawer>
</template>

<script setup lang="ts">
import { Cropper } from 'vue-advanced-cropper'
import type { Size } from 'vue-advanced-cropper'

const { aspectRatio = undefined, src = undefined } = defineProps<{
  aspectRatio?: number
  src?: string
}>()

const emit = defineEmits<{
  crop: [blob: Blob]
}>()

const ZOOM_MAXIMUM = 3
const ZOOM_MINIMUM = 1

const { t } = useI18n()
const templateCropper = useTemplateRef('cropper')

// data
const isCropping = ref(false)
const isOpen = defineModel<boolean>('open', { default: false })
const zoom = ref(ZOOM_MINIMUM)

// methods
const initStretcher = ({
  cropper,
  stretcher,
}: {
  cropper: HTMLElement
  stretcher: HTMLElement
}) => {
  stretcher.style.height = `${cropper.parentElement?.clientHeight}px`
  stretcher.style.width = `${cropper.parentElement?.clientWidth}px`
}
const onCrop = async () => {
  const canvas = templateCropper.value?.getResult()?.canvas

  if (!canvas) return

  isCropping.value = true

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.85),
  )

  isCropping.value = false

  if (!blob) return

  emit('crop', blob)
  isOpen.value = false
}

// lifecycle
watch(zoom, (current, previous) => {
  templateCropper.value?.zoom(current / previous)
})
</script>

<style>
@import url('~~/node_modules/vue-advanced-cropper/dist/style.css');
</style>

<i18n lang="yaml">
de:
  crop: Zuschneiden
  note: Der Zuschnitt wird als neue Datei gespeichert, das Original bleibt in Deinen Dateien.
  title: Bild zuschneiden
  titleSquare: Quadratisch zuschneiden
  zoom: Zoom
en:
  crop: Crop
  note: The crop is saved as a new file, so the original stays in your files.
  title: Crop the image
  titleSquare: Crop to a square
  zoom: Zoom
</i18n>
