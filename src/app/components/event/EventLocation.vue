<template>
  <div
    v-if="event.isInPerson && address?.name"
    class="relative overflow-hidden rounded-large border border-line"
  >
    <!-- the whole card is the link below, so the preview stays out of the accessibility tree -->
    <AppMap
      v-if="positionInitial"
      aria-hidden="true"
      class="h-36 rounded-none"
      :events="[{ addressByAddressId: address, name: address.name }]"
      is-static
      :position-initial
    />
    <div class="flex items-center gap-3 p-4">
      <AppIconMapPinSolid aria-hidden="true" class="shrink-0 text-fg-2" />
      <div class="flex min-w-0 flex-1 flex-col">
        <!-- the link's overlay spans the card, the copy button sits above it -->
        <AppLink
          v-if="mapsUrl"
          class="font-semibold after:absolute after:inset-0 after:content-['']"
          :is-colored="false"
          is-external
          :to="mapsUrl"
        >
          {{ address.name }}
        </AppLink>
        <span v-else class="font-semibold">{{ address.name }}</span>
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
        class="relative z-10 size-10 shrink-0 justify-center text-fg-2 hover:text-fg-1"
        size="none"
        variant="ghost"
        @click="copyAddress"
      >
        <AppIconClipboard aria-hidden="true" />
      </AppButton>
      <AppIconChevronRight
        v-if="mapsUrl"
        aria-hidden="true"
        class="shrink-0 text-fg-2"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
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
const mapsUrl = computed(() =>
  getMapsUrl({
    location: address?.location,
    platform: isAndroid ? 'android' : isIos ? 'ios' : undefined,
    text: text.value,
  }),
)
const positionInitial = computed(() =>
  address?.location
    ? {
        latitude: address.location.latitude,
        longitude: address.location.longitude,
        zoomLevel: 16,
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
en:
  copy: Copy address
  copySuccess: The address has been copied to the clipboard.
</i18n>
