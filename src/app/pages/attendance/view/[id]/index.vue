<template>
  <LoaderPage v-if="api.isFetching && !attendance" />
  <AppError v-else-if="!attendance" :error="{ status: 404 }" />
  <div v-else class="flex flex-1 flex-col">
    <LayoutTopBar>{{ title }}</LayoutTopBar>
    <LayoutPage>
      <div class="flex flex-col gap-6">
        <!-- own -->
        <header v-if="isOwn" class="flex flex-col gap-1">
          <p class="text-heading-large">{{ t('checkedIn') }}</p>
          <p v-if="event" class="font-medium">{{ event.name }}</p>
          <p class="text-body-small text-fg-2">{{ statusText }}</p>
        </header>
        <!-- someone else's -->
        <template v-else>
          <header class="flex items-center gap-4">
            <AccountProfilePicture
              v-if="contact?.accountByAccountId"
              :account-id="contact.accountByAccountId.rowId"
              class="size-18 shrink-0 rounded-full"
              height="72"
              width="72"
            />
            <ContactAvatar
              v-else
              class="size-18 shrink-0 rounded-full"
              size="72"
            />
            <div class="flex min-w-0 flex-col items-start gap-1.5">
              <div class="flex max-w-full flex-col">
                <p class="text-heading-large text-balance">
                  {{ contactName || t('contactNameUnknownShort') }}
                </p>
                <span
                  v-if="contact?.accountByAccountId"
                  class="text-body-small text-fg-2"
                >
                  {{ `@${contact.accountByAccountId.username}` }}
                </span>
              </div>
              <span
                class="rounded-full bg-surface-raised px-3 py-1 text-body-small"
              >
                {{ statusText }}
              </span>
            </div>
          </header>
        </template>

        <!-- organizer -->
        <section v-if="isOrganizer && !isOwn" class="flex flex-col gap-2">
          <div
            class="flex min-h-13 items-center gap-3 rounded-large bg-surface-raised p-3"
          >
            <AppIconToday aria-hidden="true" />
            <div class="flex flex-1 flex-col">
              <span class="text-body-small text-fg-2">
                {{ t('checkedInLabel') }}
              </span>
              <span class="font-medium">
                {{ dateTimeFormat(attendance.createdAt) }}
              </span>
            </div>
          </div>
          <div class="flex flex-col gap-1">
            <div
              class="flex min-h-13 items-center gap-3 rounded-large bg-surface-raised p-3"
            >
              <AppIconUserTag aria-hidden="true" />
              <div class="flex flex-1 flex-col">
                <span class="text-body-small text-fg-2">
                  {{ t('wristband') }}
                </span>
                <span class="font-medium">
                  {{
                    attendance.tagSerialNumber
                      ? t('wristbandWritten')
                      : t('wristbandNone')
                  }}
                </span>
              </div>
              <AppButton
                v-if="attendance.tagSerialNumber"
                :aria-label="t('tagVerify')"
                :loading="isTagVerifying"
                size="small"
                variant="secondary"
                @click="onTagVerify"
              >
                {{ t('tagVerify') }}
              </AppButton>
            </div>
            <p
              v-if="attendance.tagSerialNumber"
              class="px-3 text-body-small text-fg-2"
            >
              {{ t('tagVerifyHint') }}
            </p>
          </div>
          <AppCardButton v-if="guest" :title="t('guestView')" :to="guestTo">
            <AppIconTicket aria-hidden="true" />
            <template #suffix
              ><AppIconChevronRight aria-hidden="true"
            /></template>
          </AppCardButton>
          <AppButton
            :aria-label="t('checkOut')"
            :disabled="!canCheckOut"
            :loading="checkOutMutation.fetching.value"
            variant="secondary"
            @click="onCheckOut"
          >
            <template #prefix><AppIconLogout aria-hidden="true" /></template>
            {{ t('checkOut') }}
          </AppButton>
        </section>

        <!-- friendship and event, someone else's -->
        <template v-if="!isOwn && !isOrganizer">
          <AppButton
            :aria-label="friendLabel"
            class="w-full"
            :disabled="friendDisabled"
            :loading="friendshipRequestMutation.fetching.value"
            @click="friendAdd"
          >
            <template #prefix>
              <AppIconCheckCircle v-if="friendDisabled" aria-hidden="true" />
              <AppIconUserPlus v-else aria-hidden="true" />
            </template>
            {{ friendLabel }}
          </AppButton>
          <section v-if="event" class="flex flex-col gap-2">
            <h2 class="text-heading-medium">{{ t('atEvent') }}</h2>
            <AppCardButton v-if="eventTo" :title="event.name" :to="eventTo">
              <AppIconCalendar aria-hidden="true" />
              <template #suffix
                ><AppIconChevronRight aria-hidden="true"
              /></template>
            </AppCardButton>
            <span v-else class="font-medium">{{ event.name }}</span>
          </section>
        </template>

        <section v-if="eventApps.length" class="flex flex-col gap-2">
          <h2 class="text-heading-medium">{{ t('apps') }}</h2>
          <ul class="flex flex-col gap-2">
            <template v-for="eventApp in eventApps" :key="eventApp.rowId">
              <li
                v-if="
                  eventApp.appByAppId?.urlAttendance &&
                  eventApp.appByAppId.name &&
                  eventApp.appByAppId.iconSvg
                "
              >
                <AppCardButton
                  :title="eventApp.appByAppId.name"
                  :to="
                    eventApp.appByAppId.urlAttendance.replace(
                      '{attendance.rowId}',
                      attendance.rowId,
                    )
                  "
                >
                  <!-- eslint-disable vue/no-v-html -->
                  <span
                    aria-hidden="true"
                    class="block size-12 overflow-hidden rounded-xl [&>svg]:size-full"
                    v-html="eventApp.appByAppId.iconSvg"
                  />
                  <!-- eslint-enable vue/no-v-html -->
                  <template #suffix
                    ><AppIconChevronRight aria-hidden="true"
                  /></template>
                </AppCardButton>
              </li>
            </template>
          </ul>
        </section>

        <!-- own -->
        <template v-if="isOwn">
          <AppCardButton v-if="guest" :title="t('guestView')" :to="guestTo">
            <AppIconTicket aria-hidden="true" />
            <template #suffix
              ><AppIconChevronRight aria-hidden="true"
            /></template>
          </AppCardButton>
          <AppButton
            :aria-label="t('checkOut')"
            class="w-full"
            :disabled="!canCheckOut"
            :loading="checkOutMutation.fetching.value"
            variant="secondary-critical"
            @click="isCheckOutOpen = true"
          >
            {{ t('checkOut') }}
          </AppButton>
          <AttendanceCheckOutDrawer
            v-model:open="isCheckOutOpen"
            :is-pending="checkOutMutation.fetching.value"
            @confirm="onCheckOutConfirm"
          />
        </template>
      </div>
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'
import { FriendshipStatus } from '~~/gql/generated/graphcache'

const route = useRoute()
const { locale, t } = useI18n()

const store = useStore()
try {
  const { data: jwtUpdateData, error: jwtUpdateError } =
    await useCsrfRequestFetch('/api/model/jwt', {
      body: {
        attendanceId: route.params.id,
      },
      method: 'PUT',
    })

  if (jwtUpdateError.value) throw jwtUpdateError.value

  if (!jwtUpdateData.value?.jwtPayload) {
    throw new Error('JWT update failed: no JWT returned')
  }

  store.jwtSet(jwtUpdateData.value.jwtPayload)
} catch (error) {
  console.error('JWT update failed:', error)
}

// api data
const queryAttendance = useApiQuery({
  query: graphql(`
    query Attendance($id: UUID!) {
      attendanceByRowId(rowId: $id) {
        checkedOut
        contactByContactId {
          accountByAccountId {
            id
            rowId
            username
          }
          firstName
          id
          lastName
          language
          nickname
          rowId
        }
        createdAt
        guestByGuestId {
          contactByContactId {
            accountByAccountId {
              id
              rowId
              username
            }
            accountId
            firstName
            id
            lastName
            language
            nickname
            rowId
          }
          id
          rowId
        }
        id
        rowId
        tagSerialNumber
        updatedAt
      }
      eventByAttendanceId(attendanceId: $id) {
        accountByCreatedBy {
          id
          username
        }
        createdBy
        id
        name
        slug
        eventAppsByEventId {
          nodes {
            id
            appByAppId {
              iconSvg
              id
              name
              rowId
              url
              urlAttendance
            }
            rowId
          }
        }
        rowId
      }
    }
  `),
  variables: {
    id: route.params.id,
  },
})
const queryFriendshipStatus = useApiQuery({
  pause: computed(() => !store.signedInAccountId),
  query: graphql(`
    query FriendshipStatusByAttendance($id: UUID!) {
      friendshipStatusByAttendance(attendanceId: $id)
    }
  `),
  variables: {
    id: route.params.id,
  },
})
const api = await useApiData([queryAttendance, queryFriendshipStatus])
const attendance = computed(() => api.value.data.attendanceByRowId)
const guest = computed(() => attendance.value?.guestByGuestId)
// check-in only stores the guest, so the attendance has no contact of its own
const contact = computed(
  () =>
    attendance.value?.contactByContactId ??
    attendance.value?.guestByGuestId?.contactByContactId,
)
const contactName = computed(() =>
  contact.value ? getContactName({ contact: contact.value }) : undefined,
)
const event = computed(() => api.value.data.eventByAttendanceId)
const eventApps = computed(() => event.value?.eventAppsByEventId.nodes || [])

// auth state
const authentication = useAuthentication()
const isOrganizer = computed(
  () =>
    !!store.signedInAccountId &&
    event.value?.createdBy === store.signedInAccountId,
)
const isOwn = computed(() => {
  if (!guest.value) return false

  const accountId = guest.value.contactByContactId?.accountId

  return (
    (!!accountId && accountId === store.signedInAccountId) ||
    !!store.jwtPayload?.guests.includes(guest.value.rowId)
  )
})

// check-out mutation
const executeUrqlRequest = useExecuteUrqlRequest()
const checkOutMutation = useMutation(
  graphql(`
    mutation AttendanceCheckOut(
      $id: UUID!
      $attendancePatch: AttendancePatch!
    ) {
      updateAttendanceByRowId(
        input: { rowId: $id, attendancePatch: $attendancePatch }
      ) {
        attendance {
          id
          checkedOut
          rowId
          updatedAt
        }
      }
    }
  `),
)

const canCheckOut = computed(() =>
  Boolean(
    attendance.value &&
    !attendance.value.checkedOut &&
    (isOwn.value || isOrganizer.value),
  ),
)

const onCheckOut = async () => {
  if (!attendance.value || attendance.value.checkedOut) return
  await executeUrqlRequest({
    errorMessageI18n: t('errorAttendanceCheckOut'),
    request: checkOutMutation.executeMutation({
      id: attendance.value.rowId,
      attendancePatch: {
        checkedOut: true,
      },
    }),
  })
}

const timeZone = useTimeZone()
const dateTimeFormat = (dateTime: string) =>
  Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(dateTime))

const isCheckOutOpen = ref(false)
const onCheckOutConfirm = async () => {
  await onCheckOut()
  isCheckOutOpen.value = false
}

// tag
const isTagVerifying = ref(false)
const onTagVerify = async () => {
  if (!attendance.value) return

  if (!attendance.value.tagSerialNumber) {
    toast.info(t('tagVerifyNone'))
    return
  }

  if (!('NDEFReader' in window)) {
    toast.error(t('errorNfcNotSupported'))
    return
  }

  const controller = new AbortController()
  isTagVerifying.value = true

  try {
    const serialNumber = await nfcTagSerialNumberRead({
      reader: new NDEFReader(),
      signal: controller.signal,
    })

    // a copied link on another tag, or a tag whose serial number cannot be read, both fail here
    if (serialNumber === attendance.value.tagSerialNumber) {
      toast.success(t('tagVerifySuccess'))
    } else {
      toast.error(t('tagVerifyMismatch'))
    }
  } catch (error) {
    toast.error(t('errorTagVerify'), {
      description: error instanceof Error ? error.message : undefined,
    })
  } finally {
    controller.abort()
    isTagVerifying.value = false
  }
}

// friendship
const localePath = useLocalePath()
const friendshipStatus = computed(
  () => queryFriendshipStatus.data.value?.friendshipStatusByAttendance,
)
const friendLabel = computed(() =>
  friendshipStatus.value === FriendshipStatus.Accepted
    ? t('friends')
    : friendshipStatus.value === FriendshipStatus.Requested
      ? t('requestSent')
      : t('addFriend'),
)
const friendDisabled = computed(
  () =>
    friendshipStatus.value === FriendshipStatus.Accepted ||
    friendshipStatus.value === FriendshipStatus.Requested,
)
const guestTo = computed(() =>
  guest.value
    ? localePath({ name: 'guest-view-id', params: { id: guest.value.rowId } })
    : undefined,
)
const eventTo = computed(() =>
  event.value?.accountByCreatedBy
    ? localePath({
        name: 'event-view-username-event_name',
        params: {
          event_name: event.value.slug,
          username: event.value.accountByCreatedBy.username,
        },
      })
    : undefined,
)
const statusText = computed(() => {
  const value = attendance.value

  if (!value) return ''

  const left = value.checkedOut && value.updatedAt

  if (isOwn.value)
    return left
      ? t('statusCheckedOut', { time: dateTimeFormat(value.updatedAt) })
      : t('statusCheckedIn', { time: dateTimeFormat(value.createdAt) })

  return left
    ? t('statusLeft', { time: dateTimeFormat(value.updatedAt) })
    : t('statusHere', { time: dateTimeFormat(value.createdAt) })
})
const friendshipRequestMutation = useMutation(
  graphql(`
    mutation FriendshipRequestByAttendance(
      $input: FriendshipRequestByAttendanceInput!
    ) {
      friendshipRequestByAttendance(input: $input) {
        result
      }
    }
  `),
)
const friendAdd = async () => {
  if (!authentication.value.isSignedIn) {
    await navigateTo(
      localePath({ name: 'session-create', query: { to: route.fullPath } }),
    )
    return
  }

  const result = await executeUrqlRequest({
    errorMessageI18n: t('errorFriendshipRequest'),
    request: friendshipRequestMutation.executeMutation({
      input: { attendanceId: route.params.id },
    }),
  })

  if (!result) return

  const status = result.data?.friendshipRequestByAttendance?.result

  if (status === FriendshipStatus.Accepted) toast.success(t('toastAccepted'))
  else if (status === FriendshipStatus.Requested)
    toast.success(t('toastRequested'))
  else toast.info(t('toastPending'))

  await queryFriendshipStatus.executeQuery({ requestPolicy: 'network-only' })
}

// page
const title = computed(() => {
  if (api.value.isFetching && !attendance.value) return t('globalLoading')

  if (isOwn.value) return t('titleOwn')

  if (contactName.value) {
    return t('title', { name: contactName.value })
  }

  return t('title', { name: t('contactNameUnknown') })
})
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  addFriend: Freundschaft hinzufügen
  apps: Apps
  atEvent: Bei dieser Veranstaltung
  checkedIn: Du bist eingecheckt
  checkedInLabel: Eingecheckt
  checkOut: Auschecken
  contactNameUnknown: einen Gast
  contactNameUnknownShort: Ein Gast
  errorAttendanceCheckOut: Auschecken nicht möglich. Bitte erneut versuchen.
  errorFriendshipRequest: Die Freundschaftsanfrage konnte nicht gesendet werden.
  errorNfcNotSupported: Es wurde kein kompatibler NFC-Adapter gefunden. Versuche deinen Browser zu aktualisieren oder Google Chrome zu verwenden.
  errorTagVerify: Das Armband konnte nicht gelesen werden.
  friends: Befreundet
  guestView: Einladung anzeigen
  requestSent: Anfrage gesendet
  statusCheckedIn: Eingecheckt am {time}
  statusCheckedOut: Ausgecheckt am {time}
  statusHere: Hier seit {time}
  statusLeft: Ausgecheckt am {time}
  tagVerify: Armband prüfen
  tagVerifyHint: Bestätigt, dass es das originale Armband ist und keine Kopie seines Links
  tagVerifyMismatch: Dieses Armband ist nicht das für diese Anwesenheit beschriebene. Prüfe die Einladung des Gastes stattdessen von Hand.
  tagVerifyNone: Für diese Anwesenheit ist kein Armband gespeichert.
  tagVerifySuccess: Dieses Armband ist das für diese Anwesenheit beschriebene.
  title: Anwesenheitsdetails für {name}
  titleOwn: Deine Anwesenheit
  toastAccepted: Ihr seid jetzt befreundet.
  toastPending: Die Person erhält deine Freundschaftsanfrage, sobald sie @:{'globalSiteName'} beitritt.
  toastRequested: Freundschaftsanfrage gesendet.
  wristband: Armband
  wristbandNone: Nicht beschrieben
  wristbandWritten: Beschrieben
en:
  addFriend: Add friend
  apps: Apps
  atEvent: At this event
  checkedIn: You're checked in
  checkedInLabel: Checked in
  checkOut: Check out
  contactNameUnknown: a guest
  contactNameUnknownShort: A guest
  errorAttendanceCheckOut: Could not check out. Please try again.
  errorFriendshipRequest: The friend request could not be sent.
  errorNfcNotSupported: No compatible NFC adapter was found. Try updating your browser or use Google Chrome.
  errorTagVerify: Could not read the wristband.
  friends: Friends
  guestView: Show invitation
  requestSent: Request sent
  statusCheckedIn: Checked in on {time}
  statusCheckedOut: Checked out on {time}
  statusHere: Here since {time}
  statusLeft: Checked out on {time}
  tagVerify: Check wristband
  tagVerifyHint: Confirms it's the original wristband, not a copy of its link
  tagVerifyMismatch: This wristband is not the one written for this attendance. Check the guest's invitation by hand instead.
  tagVerifyNone: No wristband is stored for this attendance.
  tagVerifySuccess: This wristband is the one written for this attendance.
  title: Attendance Details for {name}
  titleOwn: Your Attendance
  toastAccepted: You are now friends.
  toastPending: They will get your friend request once they join @:{'globalSiteName'}.
  toastRequested: Friend request sent.
  wristband: Wristband
  wristbandNone: Not written
  wristbandWritten: Written
</i18n>
