<template>
  <div
    v-if="event.isInPerson && address?.name"
    class="overflow-hidden rounded-large border border-line"
  >
    <AppMap
      v-if="positionInitial"
      class="h-36 rounded-none"
      :events="[{ addressByAddressId: address, name: address.name }]"
      is-preview
      :position-initial
    />
    <div class="flex items-center gap-3 p-4">
      <AppIconMapPinSolid aria-hidden="true" class="shrink-0 text-fg-2" />
      <div class="flex min-w-0 flex-1 flex-col">
        <span class="font-semibold">{{ address.name }}</span>
        <span
          v-for="line in lines"
          :key="line"
          class="text-body-small text-fg-2"
        >
          {{ line }}
        </span>
      </div>
      <AppButton
        :aria-label="t('copy')"
        class="size-10 shrink-0 justify-center text-fg-2"
        size="none"
        variant="ghost"
        @click="copyAddress"
      >
        <AppIconClipboard aria-hidden="true" />
      </AppButton>
      <AppButton
        v-if="mapsUrl"
        :aria-label="t('mapsOpen')"
        class="size-10 shrink-0 justify-center text-fg-2"
        is-external
        size="none"
        :to="mapsUrl"
        variant="ghost"
      >
        <AppIconChevronRight aria-hidden="true" />
      </AppButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useMounted } from '@vueuse/core'

import type { AddressFields } from '#shared/utils/address'

const { address = undefined, event } = defineProps<{
  address?:
    | (AddressFields & {
        id?: string | null
        location?: { latitude: number; longitude: number } | null
        name?: string | null
      })
    | null
  event: {
    isInPerson?: boolean | null
  }
}>()

const { t } = useI18n()

const lines = computed(() =>
  getAddressLines(address).filter((line) => line !== address?.name),
)
const text = computed(() =>
  [address?.name, getAddressText(address)].filter(Boolean).join(', '),
)
const { isAndroid, isIos } = usePlatform()
// mobile browsers open the platform's maps app too, but only once mounted, as
// a prerendered page can't know the user agent and the hydrated link must match
// the server's
const isMounted = useMounted()
const platform = computed(() => {
  if (isAndroid) return 'android'
  if (isIos) return 'ios'

  return isMounted.value ? getBrowserPlatform(navigator) : undefined
})
const mapsUrl = computed(() =>
  getMapsUrl({
    location: address?.location,
    platform: platform.value,
    text: text.value,
  }),
)
const positionInitial = computed(() =>
  address?.location
    ? {
        latitude: address.location.latitude,
        longitude: address.location.longitude,
        // the marker fit caps the zoom at 15, so leaving fullscreen matches it
        zoomLevel: 15,
      }
    : undefined,
)

const { copy } = useCopy()
const copyAddress = async () => {
  if (await copy(text.value)) toast.success(t('copySuccess'))
}
</script>

<i18n lang="yaml">
de:
  copy: Adresse kopieren
  copySuccess: Die Adresse wurde in die Zwischenablage kopiert.
  mapsOpen: In Karten öffnen
en:
  copy: Copy address
  copySuccess: The address has been copied to the clipboard.
  mapsOpen: Open in Maps
</i18n>
