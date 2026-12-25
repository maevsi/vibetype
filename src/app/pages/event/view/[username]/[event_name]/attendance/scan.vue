<template>
  <Loader :api is-page>
    <div
      v-if="event && route.params.username === store.signedInUsername"
      class="fixed inset-0 z-20 overflow-hidden bg-black text-fg-1-on-hero"
    >
      <ClientOnly>
        <LazyAppQrCodeStream
          class="absolute inset-0"
          :paused="!!result"
          :torch="isTorchOn"
          :variant="resultLook?.variant"
          @camera-on="onCameraOn"
          @detect="onDetect"
        />
      </ClientOnly>
      <div
        class="absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] flex items-center justify-between gap-2"
      >
        <AppButton
          :aria-label="t('close')"
          class="size-11 justify-center rounded-full bg-scrim backdrop-blur-md"
          size="none"
          variant="ghost"
          @click="store.navigateBack(attendancePath)"
        >
          <AppIconClose />
        </AppButton>
        <span
          class="flex h-8 items-center rounded-full bg-scrim px-3.5 text-body-small tabular-nums backdrop-blur-md"
        >
          {{
            t('headcount', {
              here: summary.here.length,
              total: summary.total,
            })
          }}
        </span>
        <AppButton
          v-if="isTorchSupported"
          :aria-label="t('torch')"
          :aria-pressed="isTorchOn"
          class="size-11 justify-center rounded-full backdrop-blur-md"
          :class="
            isTorchOn ? 'bg-surface-fixed text-on-surface-fixed' : 'bg-scrim'
          "
          size="none"
          variant="ghost"
          @click="isTorchOn = !isTorchOn"
        >
          <AppIconBolt />
        </AppButton>
        <span v-else class="size-11" />
      </div>
      <div
        v-if="!result"
        class="absolute inset-x-8 top-[calc(50%+6rem)] mx-auto flex w-fit flex-col items-center gap-0.5 rounded-pill bg-scrim px-4 py-2 text-center backdrop-blur-md"
      >
        <h1 class="m-0 text-headline">{{ t('title') }}</h1>
        <p class="m-0 text-body-small">{{ t('hint') }}</p>
      </div>
      <AppScanResult
        v-if="result && resultLook"
        class="absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] mx-auto max-w-lg"
        :description="resultDetail"
        :status="resultStatus"
        :title="result.guest?.name ?? t('unknownTitle')"
        :variant="resultLook.variant"
      >
        <div
          v-if="result.kind === 'checkedIn' && result.guest?.feedbackReason"
          class="flex items-start gap-3 rounded-inner bg-surface-raised px-4 py-3 text-body-small"
        >
          <AppIconChatBubbleBottomCenterText
            aria-hidden="true"
            class="size-5 shrink-0 text-fg-2"
          />
          <p class="m-0 break-words whitespace-pre-line">
            <span class="sr-only">{{ t('note') }}</span>
            {{ result.guest.feedbackReason }}
          </p>
        </div>
        <div class="flex flex-col gap-2">
          <AppButton :aria-label="t('next')" @click="result = undefined">
            {{ t('next') }}
            <template #prefix>
              <AppIconQrCode />
            </template>
          </AppButton>
          <AppButton
            v-if="result.kind === 'here'"
            :aria-label="t('checkOut')"
            :loading="isUpdating"
            variant="secondary"
            @click="onCheckOut"
          >
            {{ t('checkOut') }}
          </AppButton>
          <AppButton
            v-if="result.kind === 'declined'"
            :aria-label="t('checkInAnyway')"
            :loading="isUpdating"
            variant="secondary"
            @click="onCheckInAnyway"
          >
            {{ t('checkInAnyway') }}
          </AppButton>
        </div>
        <div
          v-if="result.kind === 'checkedIn'"
          class="flex flex-wrap items-center justify-between gap-x-4"
        >
          <AppButton
            v-if="isNfcSupported"
            :aria-label="t('tagWrite')"
            class="min-h-11 text-body underline underline-offset-3"
            :loading="isTagWriting"
            size="none"
            variant="ghost"
            @click="onTagWrite"
          >
            {{ t('tagWrite') }}
            <template #prefix>
              <AppIconUserTag aria-hidden="true" class="size-5" />
            </template>
          </AppButton>
          <AppButton
            :aria-label="t('undo')"
            class="ml-auto min-h-11 text-body underline underline-offset-3"
            :loading="isUpdating"
            size="none"
            variant="ghost"
            @click="onUndo"
          >
            {{ t('undo') }}
            <template #prefix>
              <AppIconArrowRotateLeft aria-hidden="true" class="size-5" />
            </template>
          </AppButton>
        </div>
      </AppScanResult>
    </div>
    <AppError v-else :error="{ status: 403 }" />
  </Loader>
</template>

<script setup lang="ts">
import type { DetectedBarcode } from 'vue-qrcode-reader'

import type { AppScanResultVariant } from '~/components/app/AppScanResult.vue'
import type { AttendanceGuest } from '~/utils/attendance'
import { InvitationFeedback } from '~~/gql/generated/graphcache'

const { locale, t } = useI18n()
const store = useStore()
const localePath = useLocalePath()
const timeZone = useTimeZone()

// validation
await useSignInRequired()
const route = useRoute()
const { createA11yError } = useA11yError()
if (
  store.signedInUsername &&
  route.params.username !== store.signedInUsername
) {
  throw createA11yError({
    status: 403,
  })
}

// api data
const queryEventAttendance = useApiQuery({
  query: eventAttendanceQuery,
  variables: {
    slug: route.params.event_name,
    username: route.params.username,
  },
})
const api = await useApiData([queryEventAttendance])
const account = computed(() => api.value.data.accountByUsername)
const event = computed(() => account.value?.eventsByCreatedBy.nodes[0])
const { checkIn, checkOut, guests, summary } = useEventAttendance(event)

// page
useAppErrorWatch(() => {
  if (api.value.isFetching && !event.value) return
  if (!event.value) {
    return {
      data: { vibetype: t('errorEventMissing') },
      message: 'Event unavailable',
      status: 404,
    }
  }
})
useHeadDefault({ title: t('title') })
// leaving goes back to the list instead of opening it anew, as going back from a new one would reopen the camera
const attendancePath = computed(() =>
  localePath({
    name: 'event-view-username-event_name-attendance',
    params: route.params,
  }),
)

// camera
const isTorchSupported = ref(false)
const isTorchOn = ref(false)
const onCameraOn = (capabilities: Partial<MediaTrackCapabilities>) => {
  // the torch is not in the standard capabilities yet, though mobile browsers report it
  isTorchSupported.value = 'torch' in capabilities && !!capabilities.torch
}

// result
type Result = {
  attendanceRowId?: string
  guest?: AttendanceGuest
  kind: 'checkedIn' | 'declined' | 'here' | 'unknown'
}
const result = ref<Result>()
const isUpdating = ref(false)
const resultLooks: Record<Result['kind'], { variant: AppScanResultVariant }> = {
  checkedIn: { variant: 'going' },
  declined: { variant: 'error' },
  here: { variant: 'pending' },
  unknown: { variant: 'error' },
}
const resultLook = computed(() =>
  result.value ? resultLooks[result.value.kind] : undefined,
)
const timeFormat = computed(
  () => new Intl.DateTimeFormat(locale.value, { timeStyle: 'short', timeZone }),
)
const resultStatus = computed(() => {
  switch (result.value?.kind) {
    case 'checkedIn':
      return t('checkedIn')
    case 'declined':
      return t('declined')
    case 'here':
      return t('hereSince', {
        time: result.value.guest?.hereSince
          ? timeFormat.value.format(new Date(result.value.guest.hereSince))
          : '',
      })
    default:
      return t('unknown')
  }
})
const resultDetail = computed(() => {
  const guest = result.value?.guest

  switch (result.value?.kind) {
    case 'checkedIn':
      return guest?.companionCount
        ? t('companions', { count: guest.companionCount }, guest.companionCount)
        : t('companionsNone')
    case 'declined':
      return t('declinedDetail')
    case 'here':
      return t('hereDetail')
    default:
      return t('unknownDetail', { event: event.value?.name })
  }
})
const resultCheckIn = async (guest: AttendanceGuest) => {
  isUpdating.value = true

  try {
    const attendanceRowId = await checkIn(guest, t('errorCheckIn'))

    if (!attendanceRowId) {
      result.value = undefined
      return
    }

    result.value = { attendanceRowId, guest, kind: 'checkedIn' }
  } finally {
    isUpdating.value = false
  }
}
const onDetect = async (detectedCodes: DetectedBarcode[]) => {
  const guestRowId = detectedCodes[0]?.rawValue
  if (!guestRowId || result.value) return

  const guest = guests.value.find(({ rowId }) => rowId === guestRowId)

  if (!guest) {
    result.value = { kind: 'unknown' }
    return
  }

  if (guest.isHere) {
    result.value = { guest, kind: 'here' }
    return
  }

  if (guest.feedback === InvitationFeedback.Canceled) {
    result.value = { guest, kind: 'declined' }
    return
  }

  result.value = { guest, kind: 'checkedIn' }
  await resultCheckIn(guest)
}
const onCheckInAnyway = () => {
  if (result.value?.guest) resultCheckIn(result.value.guest)
}
const resultCheckOut = async (toastMessage: string) => {
  const attendanceRowId =
    result.value?.attendanceRowId ?? result.value?.guest?.attendance?.rowId
  if (!attendanceRowId) return

  isUpdating.value = true

  try {
    if (await checkOut(attendanceRowId, t('errorCheckOut'))) {
      toast.success(toastMessage)
      result.value = undefined
    }
  } finally {
    isUpdating.value = false
  }
}
const onCheckOut = () =>
  resultCheckOut(t('checkedOut', { name: result.value?.guest?.name }))
const onUndo = () => resultCheckOut(t('undone'))

// nfc
const { attendanceTagWrite, isNfcSupported } = useAttendanceTag()
const isTagWriting = ref(false)
const onTagWrite = async () => {
  const attendanceRowId = result.value?.attendanceRowId
  if (!attendanceRowId) return

  isTagWriting.value = true

  try {
    await attendanceTagWrite(attendanceRowId)
  } finally {
    isTagWriting.value = false
  }
}
</script>

<i18n lang="yaml">
de:
  checkedIn: Eingecheckt
  checkedOut: '{name} ist ausgecheckt'
  checkInAnyway: Trotzdem einchecken
  checkOut: Auschecken
  close: Schließen
  companions: Bringt {count} Begleitperson mit | Bringt {count} Begleitpersonen mit
  companionsNone: Ohne Begleitung
  declined: Hat abgesagt
  declinedDetail: Laut der Antwort kommt dieser Gast nicht. Einlassen kannst Du trotzdem.
  errorCheckIn: Der Gast konnte nicht eingecheckt werden.
  errorCheckOut: Der Gast konnte nicht ausgecheckt werden.
  errorEventMissing: Diese Veranstaltung ist nicht verfügbar. Wenn Dir jemand einen Link geschickt hat, frage nach einem neuen.
  headcount: '{here} von {total} da'
  hereDetail: Dieses Ticket wurde schon gescannt. Prüfe, ob es der Person vor Dir gehört.
  hereSince: Schon da seit {time}
  hint: Gäste finden es auf ihrer Einladungsseite
  next: Nächster Gast
  note: 'Nachricht:'
  tagWrite: Tag schreiben
  title: Ticket scannen
  torch: Taschenlampe
  undo: Check-in rückgängig machen
  undone: Check-in rückgängig gemacht
  unknown: Kein Ticket für diese Veranstaltung
  unknownDetail: Prüfe, ob der Gast das Ticket für „{event}“ zeigt.
  unknownTitle: Unbekanntes Ticket
en:
  checkedIn: Checked in
  checkedOut: '{name} is checked out'
  checkInAnyway: Check in anyway
  checkOut: Check out
  close: Close
  companions: Brings {count} companion | Brings {count} companions
  companionsNone: No companions
  declined: Declined the invitation
  declinedDetail: Their reply says they're not coming. You can still let them in.
  errorCheckIn: Failed to check the guest in.
  errorCheckOut: Failed to check the guest out.
  errorEventMissing: This event isn't available. If someone sent you a link, ask them for a new one.
  headcount: '{here} of {total} here'
  hereDetail: This ticket was scanned before. Check that it belongs to the person in front of you.
  hereSince: Already here since {time}
  hint: Guests find it on their invitation page
  next: Next guest
  note: 'Note:'
  tagWrite: Write tag
  title: Scan ticket
  torch: Flashlight
  undo: Undo check-in
  undone: Check-in undone
  unknown: Not a ticket for this event
  unknownDetail: Check that the guest shows the ticket for “{event}”.
  unknownTitle: Unknown ticket
</i18n>
