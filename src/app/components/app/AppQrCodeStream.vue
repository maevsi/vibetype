<template>
  <QrcodeStream
    :paused
    :torch
    @camera-on="onCameraOn"
    @detect="emit('detect', $event)"
    @error="onError"
  >
    <div
      class="group/qr-code-stream relative size-full text-fg-1-on-hero"
      data-slot="qr-code-stream"
      :data-variant="variant"
    >
      <div
        v-if="loading"
        class="flex h-full items-center justify-center text-body-small"
      >
        {{ t('globalLoading') }}
      </div>
      <div
        aria-hidden="true"
        class="pointer-events-none absolute top-1/2 left-1/2 size-50 -translate-x-1/2 -translate-y-[60%]"
      >
        <span
          class="absolute top-0 left-0 size-8 rounded-tl-inner border-t-3 border-l-3"
        />
        <span
          class="absolute top-0 right-0 size-8 rounded-tr-inner border-t-3 border-r-3"
        />
        <span
          class="absolute bottom-0 left-0 size-8 rounded-bl-inner border-b-3 border-l-3"
        />
        <span
          class="absolute right-0 bottom-0 size-8 rounded-br-inner border-r-3 border-b-3"
        />
      </div>
      <!-- a result frames the camera in its color at once -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 transition-shadow duration-100 group-data-[variant=error]/qr-code-stream:inset-ring-6 group-data-[variant=error]/qr-code-stream:inset-ring-error group-data-[variant=going]/qr-code-stream:inset-ring-6 group-data-[variant=going]/qr-code-stream:inset-ring-action-primary group-data-[variant=pending]/qr-code-stream:inset-ring-6 group-data-[variant=pending]/qr-code-stream:inset-ring-status-pending"
      />
    </div>
  </QrcodeStream>
</template>

<script lang="ts">
import wasmFile from 'zxing-wasm/reader/zxing_reader.wasm?url'
import {
  QrcodeStream,
  setZXingModuleOverrides,
  type DetectedBarcode,
  type EmittedError,
} from 'vue-qrcode-reader'

import type { AppScanResultVariant } from './AppScanResult.vue'

setZXingModuleOverrides({
  locateFile: (path, prefix) => {
    if (path.endsWith('.wasm')) {
      return wasmFile
    }
    return prefix + path
  },
})

export default {
  components: {
    QrcodeStream,
  },
}
</script>

<script setup lang="ts">
// compiler
const {
  paused = false,
  torch = false,
  variant = undefined,
} = defineProps<{
  paused?: boolean
  torch?: boolean
  variant?: AppScanResultVariant
}>()

const emit = defineEmits<{
  'camera-on': [capabilities: Partial<MediaTrackCapabilities>]
  detect: [detectedCodes: DetectedBarcode[]]
  error: [error: EmittedError]
}>()

const { t } = useI18n()

// loading
const loading = ref(true)
const onCameraOn = (capabilities: Partial<MediaTrackCapabilities>) => {
  loading.value = false
  emit('camera-on', capabilities)
}

// error
const alertError = useAlertError()
const onError = async (error: Error) => {
  let errorMessage: string = error.message

  if (error.name === 'NotAllowedError') {
    errorMessage = t('errorCameraNotAllowed', {
      hintBrowserSettings: t('hintBrowserSettings'),
    }) as string
  } else if (error.name === 'NotFoundError') {
    errorMessage = t('errorCameraNotFound') as string
  } else if (error.name === 'NotSupportedError') {
    errorMessage = t('errorCameraNotSupported') as string
  } else if (error.name === 'NotReadableError') {
    errorMessage = t('errorCameraNotReadable') as string
  } else if (error.name === 'OverconstrainedError') {
    errorMessage = t('errorCameraOverconstrained') as string
  } else if (error.name === 'StreamApiNotSupportedError') {
    errorMessage = t('errorCameraStreamApiNotSupported') as string
  }

  alertError(errorMessage)
  emit('error', error)
}
</script>

<i18n lang="yaml">
de:
  errorCameraNotAllowed: Berechtigung zum Kamerazugriff fehlt. {hintBrowserSettings}
  errorCameraNotFound: Konnte keine geeignete Kamera finden.
  errorCameraNotReadable: Zugriff auf die Kamera nicht möglich. Wird sie von einem anderen Programm verwendet?
  errorCameraNotSupported: Die Webseite wird nicht über eine sichere Verbindung geladen.
  errorCameraOverconstrained: Frontkamerazugriff ist nicht möglich.
  errorCameraStreamApiNotSupported: Der Browser unterstützt den Zugriff auf Videostreams nicht.
  hintBrowserSettings: Sieh in Deinen Browser-Einstellungen nach.
en:
  errorCameraNotAllowed: Need camera access permissions. {hintBrowserSettings}
  errorCameraNotFound: Could not find a suitable camera.
  errorCameraNotReadable: Could not access camera. Is it in use by another program right now?
  errorCameraNotSupported: The web page is not loaded over a secure connection.
  errorCameraOverconstrained: Could not access front camera.
  errorCameraStreamApiNotSupported: Your browser does not support access to video streams.
  hintBrowserSettings: Check your browser settings.
</i18n>
