<template>
  <Loader :api is-page>
    <div
      v-if="event && route.params.username === store.signedInUsername"
      class="fixed inset-0 z-20 overflow-hidden bg-black text-white"
    >
      <ClientOnly>
        <LazyAppQrCodeStream
          class="absolute inset-0"
          :paused="!!result"
          :torch="isTorchOn"
          @camera-on="onCameraOn"
          @detect="onDetect"
        />
      </ClientOnly>
      <div
        class="absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] flex items-center justify-between gap-2"
      >
        <AppButton
          :aria-label="t('close')"
          class="size-11 justify-center rounded-full bg-black/45 backdrop-blur-md"
          size="none"
          variant="ghost"
          @click="store.navigateBack(attendancePath)"
        >
          <AppIconClose />
        </AppButton>
        <span
          class="flex h-8 items-center rounded-full bg-black/45 px-3.5 text-body-small backdrop-blur-md"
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
          :class="isTorchOn ? 'bg-white text-black' : 'bg-black/45'"
          size="none"
          variant="ghost"
          @click="isTorchOn = !isTorchOn"
        >
          <AppIconBolt />
        </AppButton>
        <span v-else class="size-11" />
      </div>
      <div
        aria-hidden="true"
        class="pointer-events-none absolute top-1/2 left-1/2 size-64 -translate-x-1/2 -translate-y-[60%]"
      >
        <span
          class="absolute top-0 left-0 size-12 rounded-tl-3xl border-t-4 border-l-4"
        />
        <span
          class="absolute top-0 right-0 size-12 rounded-tr-3xl border-t-4 border-r-4"
        />
        <span
          class="absolute bottom-0 left-0 size-12 rounded-bl-3xl border-b-4 border-l-4"
        />
        <span
          class="absolute right-0 bottom-0 size-12 rounded-br-3xl border-r-4 border-b-4"
        />
      </div>
      <div
        v-if="!result"
        class="absolute inset-x-8 top-[calc(50%+7.5rem)] flex flex-col items-center gap-1 text-center"
      >
        <h1 class="m-0 text-title3">{{ t('title') }}</h1>
        <p class="m-0 text-body-small text-white/75">{{ t('hint') }}</p>
      </div>
      <div
        v-if="!result"
        class="absolute inset-x-4 bottom-[max(2rem,env(safe-area-inset-bottom))] flex justify-center"
      >
        <AppButton
          :aria-label="t('findByName')"
          class="h-11 rounded-full bg-black/45 px-4 backdrop-blur-md"
          size="none"
          variant="ghost"
          @click="store.navigateBack(attendancePath)"
        >
          {{ t('findByName') }}
          <template #prefix>
            <AppIconSearch class="size-5" />
          </template>
        </AppButton>
      </div>
      <section
        v-if="result"
        aria-live="polite"
        class="absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] mx-auto flex max-w-lg flex-col items-center gap-5 rounded-[32px] bg-surface px-6 pt-8 pb-6 text-fg-1"
      >
        <span
          aria-hidden="true"
          class="flex size-18 items-center justify-center rounded-full"
          :class="resultLook.circle"
        >
          <component :is="resultLook.icon" class="size-10" />
        </span>
        <div class="flex flex-col items-center gap-1 text-center">
          <p class="m-0 text-body-small font-semibold" :class="resultLook.text">
            {{ resultStatus }}
          </p>
          <h1 class="m-0 text-heading-large text-balance">
            {{ result.guest?.name ?? t('unknownTitle') }}
          </h1>
          <p class="m-0 text-fg-2">{{ resultDetail }}</p>
        </div>
        <div
          v-if="result.kind === 'checkedIn' && result.guest?.feedbackReason"
          class="flex items-start gap-3 self-stretch rounded-medium bg-surface-raised px-4 py-3 text-body-small"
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
        <div class="grid auto-cols-fr grid-flow-col gap-2 self-stretch">
          <AppButton
            v-if="result.kind === 'checkedIn' && isNfcSupported"
            :aria-label="t('tagWrite')"
            :loading="isTagWriting"
            variant="secondary"
            @click="onTagWrite"
          >
            {{ t('tagWrite') }}
            <template #prefix>
              <AppIconUserTag />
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
          <AppButton :aria-label="t('next')" @click="result = undefined">
            {{ t('next') }}
          </AppButton>
        </div>
        <AppButton
          v-if="result.kind === 'checkedIn'"
          :aria-label="t('undo')"
          class="text-body-small text-fg-2"
          :loading="isUpdating"
          size="none"
          variant="ghost"
          @click="onUndo"
        >
          {{ t('undo') }}
        </AppButton>
      </section>
    </div>
    <AppError v-else :error="{ status: 403 }" />
  </Loader>
</template>

<script lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'
</script>

<script setup lang="ts">
import type { DetectedBarcode } from 'vue-qrcode-reader'

import type { AttendanceGuest } from '~/utils/attendance'
import { InvitationFeedback } from '~~/gql/generated/graphcache'

import {
  AppIconCheckCircleSolid,
  AppIconHourglassOutline,
  AppIconStateError,
} from '#components'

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
const resultLooks = {
  checkedIn: {
    circle: 'bg-success-tint text-link',
    icon: AppIconCheckCircleSolid,
    text: 'text-link',
  },
  declined: {
    circle: 'bg-danger-tint text-error',
    icon: AppIconStateError,
    text: 'text-error',
  },
  here: {
    circle: 'bg-warning-tint text-fg-1',
    icon: AppIconHourglassOutline,
    text: 'text-fg-1',
  },
  unknown: {
    circle: 'bg-danger-tint text-error',
    icon: AppIconStateError,
    text: 'text-error',
  },
}
const resultLook = computed(() => resultLooks[result.value?.kind ?? 'unknown'])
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
// tags carry a link to the check-in, which wristbands at the door can open
const { isAndroid } = usePlatform()
// browsers other than Chrome lack Web NFC, which the Android app makes up for with a screen of its own
const isNfcApp = () => !('NDEFReader' in window) && !!isAndroid
const isNfcSupported = ref(false)
onMounted(() => {
  isNfcSupported.value = 'NDEFReader' in window || isNfcApp()
})
const isTagWriting = ref(false)
const { siteUrlTyped: siteUrl } = useSiteUrl()
const executeUrqlRequest = useExecuteUrqlRequest()
const tagSerialNumberUpdateMutation = useMutation(
  graphql(`
    mutation AttendanceTagSerialNumberUpdate(
      $id: UUID!
      $attendancePatch: AttendancePatch!
    ) {
      updateAttendanceByRowId(
        input: { rowId: $id, attendancePatch: $attendancePatch }
      ) {
        attendance {
          id
          rowId
          tagSerialNumber
        }
      }
    }
  `),
)
const onTagWrite = async () => {
  const attendanceRowId = result.value?.attendanceRowId
  if (!attendanceRowId) return

  const writeUrl = `https://${siteUrl.host}${localePath({
    name: 'attendance-view-id',
    params: { id: attendanceRowId },
  })}`

  if (isNfcApp()) {
    // the app loads this page again with the answer, which needs the attendance to store the serial number for
    const returnUrl = new URL(window.location.href)
    returnUrl.searchParams.set('attendance', attendanceRowId)
    window.location.href = nfcAppUrl({
      returnUrl: returnUrl.toString(),
      writeUrl,
    })
    return
  }

  isTagWriting.value = true

  try {
    const serialNumber = await tagWrite({
      records: [{ recordType: 'url', data: writeUrl }],
    })
    if (serialNumber === null) return

    toast.success(t('tagWritten'))

    if (!serialNumber) return

    await tagSerialNumberSave({ attendanceRowId, serialNumber })
  } finally {
    isTagWriting.value = false
  }
}
const tagSerialNumberSave = ({
  attendanceRowId,
  serialNumber,
}: {
  attendanceRowId: string
  serialNumber: string
}) =>
  executeUrqlRequest({
    errorMessageI18n: t('errorTagSerialNumberSave'),
    request: tagSerialNumberUpdateMutation.executeMutation({
      id: attendanceRowId,
      attendancePatch: { tagSerialNumber: serialNumber },
    }),
  })
const nfcErrorMessage = ({
  message,
  name,
}: {
  message: string
  name: string
}) => {
  const errorMessages: Record<string, string> = {
    AbortError: t('errorNfcAbort'),
    NetworkError: t('errorNfcNetwork'),
    NotAllowedError: t('errorNfcNotAllowed'),
    NotReadableError: t('errorNfcNotReadable'),
    NotSupportedError: t('errorNfcNotSupported'),
  }

  return errorMessages[name] ?? message
}
// the answer of the app's NFC screen, see `isNfcApp`
onMounted(async () => {
  const { attendance, nfcError, nfcSerialNumber, ...query } = route.query
  if (typeof attendance !== 'string') return

  await navigateTo({ query }, { replace: true })

  if (typeof nfcError === 'string') {
    toast.warning(t('globalError'), {
      description: nfcErrorMessage({ message: nfcError, name: nfcError }),
    })
    return
  }
  if (typeof nfcSerialNumber !== 'string') return

  toast.success(t('tagWritten'))
  await tagSerialNumberSave({
    attendanceRowId: attendance,
    serialNumber: nfcSerialNumber,
  })
})
// resolves with the tag's serial number, `undefined` when it has none, or `null` when writing failed
const tagWrite = async (data: NDEFMessageSource) => {
  const controller = new AbortController()

  try {
    const reader = new NDEFReader()
    // reading the tag first keeps its serial number, which tells this tag apart from a copy of its link later
    const serialNumber = await nfcTagSerialNumberRead({
      reader,
      signal: controller.signal,
    })
    await reader.write(data)
    return serialNumber
  } catch (error) {
    toast.warning(t('globalError'), {
      description:
        error instanceof DOMException
          ? nfcErrorMessage({ message: error.message, name: error.name })
          : String(error),
    })
    return null
  } finally {
    controller.abort()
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
  errorNfcAbort: Das Schreiben wurde unterbrochen. Versuch es noch einmal.
  errorNfcNetwork: Die Verbindung zum Tag ist abgebrochen. Halte es still an das Gerät und versuch es noch einmal.
  errorNfcNotAllowed: Der Zugriff auf NFC ist nicht erlaubt. Sieh in Deinen Browser-Einstellungen nach.
  errorNfcNotReadable: Auf NFC kann gerade nicht zugegriffen werden. Wird es von einer anderen App verwendet?
  errorNfcNotSupported: Dieses Gerät kann keine NFC-Tags beschreiben.
  errorTagSerialNumberSave: Die Seriennummer des Tags konnte nicht gespeichert werden.
  findByName: Nach Namen suchen
  headcount: '{here} von {total} da'
  hereDetail: Dieses Ticket wurde schon gescannt. Prüfe, ob es der Person vor Dir gehört.
  hereSince: Schon da seit {time}
  hint: Gäste finden es auf ihrer Einladungsseite
  next: Nächster Gast
  note: 'Nachricht:'
  tagWrite: Tag schreiben
  tagWritten: Tag beschrieben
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
  errorNfcAbort: Writing was interrupted. Try again.
  errorNfcNetwork: The connection to the tag dropped. Hold it still against the device and try again.
  errorNfcNotAllowed: NFC access isn't allowed. Check your browser settings.
  errorNfcNotReadable: NFC can't be accessed right now. Is another app using it?
  errorNfcNotSupported: This device can't write NFC tags.
  errorTagSerialNumberSave: Failed to save the tag's serial number.
  findByName: Find by name
  headcount: '{here} of {total} here'
  hereDetail: This ticket was scanned before. Check that it belongs to the person in front of you.
  hereSince: Already here since {time}
  hint: Guests find it on their invitation page
  next: Next guest
  note: 'Note:'
  tagWrite: Write tag
  tagWritten: Tag written
  title: Scan ticket
  torch: Flashlight
  undo: Undo check-in
  undone: Check-in undone
  unknown: Not a ticket for this event
  unknownDetail: Check that the guest shows the ticket for “{event}”.
  unknownTitle: Unknown ticket
</i18n>
