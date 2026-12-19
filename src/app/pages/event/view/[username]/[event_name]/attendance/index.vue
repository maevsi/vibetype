<template>
  <Loader :api is-page>
    <div
      v-if="event && route.params.username === store.signedInUsername"
      class="flex flex-1 flex-col"
    >
      <LayoutTopBar>
        <span class="block truncate">{{ t('title') }}</span>
        <span class="block truncate text-body-small text-fg-2">
          {{ event.name }}
        </span>
      </LayoutTopBar>
      <LayoutPage>
        <div class="flex flex-col gap-6">
          <section
            :aria-label="t('headcountTitle')"
            class="flex flex-col gap-3"
          >
            <i18n-t
              class="m-0 flex items-baseline gap-2 text-title3 text-fg-2"
              keypath="headcount"
              tag="p"
            >
              <template #here>
                <span
                  class="text-[56px] leading-none font-extrabold tracking-tight text-fg-1 tabular-nums"
                >
                  {{ summary.here.length }}
                </span>
              </template>
              <template #total>{{ summary.total }}</template>
            </i18n-t>
            <div
              :aria-label="t('headcountTitle')"
              :aria-valuemax="summary.total"
              aria-valuemin="0"
              :aria-valuenow="summary.here.length"
              class="h-2 overflow-hidden rounded-full bg-surface-raised"
              role="progressbar"
            >
              <div
                class="h-full rounded-full bg-action-primary transition-[width] duration-300"
                :style="{ width: `${progress}%` }"
              />
            </div>
            <p
              v-if="summary.companionCount"
              class="m-0 text-body-small text-fg-2"
            >
              {{
                t(
                  'companionCount',
                  { count: summary.companionCount },
                  summary.companionCount,
                )
              }}
            </p>
          </section>
          <div class="flex flex-col gap-3">
            <AppInputSearch v-model="search" :placeholder="t('search')" />
            <AppTabs
              v-if="!search"
              v-model="list"
              :aria-label="t('listLabel')"
              is-filled
              :items="tabs.map((tab) => ({ label: tab.label, value: tab.id }))"
            />
          </div>
          <AppCard
            v-if="guestsShown.length"
            class="flex flex-col items-stretch divide-y-2 divide-surface p-0"
          >
            <button
              v-for="guest in guestsShown"
              :key="guest.rowId"
              :aria-label="t('guestOpen', { name: guest.name })"
              class="flex min-h-16 w-full cursor-pointer items-center gap-3 py-2 pr-3 pl-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2"
              type="button"
              @click="onGuestOpen(guest)"
            >
              <span
                aria-hidden="true"
                class="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-body-small text-fg-2"
              >
                {{ getInitials(guest.name) }}
              </span>
              <div class="flex min-w-0 flex-1 flex-col">
                <span class="truncate">{{ guest.name }}</span>
                <span class="text-body-small text-fg-2">
                  {{ getGuestDetail(guest) }}
                </span>
              </div>
              <span
                v-if="guest.hereSince"
                class="flex shrink-0 items-center gap-1 text-body-small text-link"
              >
                <AppIconCheckCircleSolid aria-hidden="true" class="size-5" />
                <span class="sr-only">{{ t('here') }}</span>
                <AppTime
                  :datetime="guest.hereSince"
                  :options="{ timeStyle: 'short' }"
                />
              </span>
            </button>
          </AppCard>
          <p v-else class="m-0 text-center text-fg-2">
            {{ emptyText }}
          </p>
          <AppDrawer v-model="isDrawerOpen">
            <template #title>{{ guestSelected?.name }}</template>
            <template #description>{{ t('drawerDescription') }}</template>
            <p v-if="guestSelected" class="m-0 text-fg-2">
              {{ getGuestDetail(guestSelected) }}
            </p>
            <template v-if="guestSelected" #footer>
              <template v-if="guestSelected.isHere">
                <AppButton
                  v-if="isNfcSupported"
                  :aria-label="t('tagWrite')"
                  :disabled="isActing"
                  :on-click="() => onTagWrite(guestSelected!)"
                >
                  {{ t('tagWrite') }}
                  <template #prefix>
                    <AppIconUserTag />
                  </template>
                </AppButton>
                <AppButton
                  :aria-label="t('checkOut')"
                  :disabled="isActing"
                  :on-click="() => onCheckOut(guestSelected!)"
                  variant="secondary"
                >
                  {{ t('checkOut') }}
                </AppButton>
              </template>
              <template v-else>
                <AppButton
                  :aria-label="t('checkIn')"
                  :disabled="isActing"
                  :on-click="() => onCheckIn(guestSelected!)"
                >
                  {{ t('checkIn') }}
                </AppButton>
                <AppButton
                  v-if="isNfcSupported"
                  :aria-label="t('checkInTagWrite')"
                  :disabled="isActing"
                  :on-click="() => onCheckIn(guestSelected!, true)"
                  variant="secondary"
                >
                  {{ t('checkInTagWrite') }}
                  <template #prefix>
                    <AppIconUserTag />
                  </template>
                </AppButton>
              </template>
            </template>
          </AppDrawer>
        </div>
        <template #bottom>
          <AppButton
            :aria-label="t('scan')"
            class="w-full max-w-2xl"
            :to="
              localePath({
                name: 'event-view-username-event_name-attendance-scan',
                params: route.params,
              })
            "
          >
            {{ t('scan') }}
            <template #prefix>
              <AppIconQrCode />
            </template>
          </AppButton>
        </template>
      </LayoutPage>
    </div>
    <AppError v-else :error="{ status: 403 }" />
  </Loader>
</template>

<script setup lang="ts">
import type { AttendanceGuest } from '~/utils/attendance'
import { InvitationFeedback } from '~~/gql/generated/graphcache'

const { t } = useI18n()
const store = useStore()
const localePath = useLocalePath()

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
  if (
    store.signedInUsername &&
    route.params.username !== store.signedInUsername
  ) {
    return {
      data: { vibetype: t('errorPermissionDenied') },
      message: 'Permission denied',
      status: 403,
    }
  }
  if (!event.value) {
    return {
      data: { vibetype: t('errorEventMissing') },
      message: 'Event unavailable',
      status: 404,
    }
  }
})
const title = computed(() => {
  if (api.value.isFetching && !event.value) return t('globalLoading')
  if (!event.value) return

  return `${t('title')} · ${event.value.name}`
})
useHeadDefault({ title })

// headcount
const progress = computed(() =>
  summary.value.total
    ? Math.round((summary.value.here.length / summary.value.total) * 100)
    : 0,
)

// guests
const search = ref('')
const list = ref('expected')
const tabs = computed(() => [
  {
    id: 'expected' as const,
    label: t('expected', { count: summary.value.expected.length }),
  },
  {
    id: 'here' as const,
    label: t('hereCount', { count: summary.value.here.length }),
  },
])
// a search covers every guest, as the one at the door may have declined or already be inside
const guestsShown = computed(() => {
  if (search.value) {
    return getAttendanceGuestsSorted([
      ...summary.value.here,
      ...summary.value.expected,
      ...guestsDeclined.value,
    ]).filter((guest) => isSearchTextMatch(guest.searchText, search.value))
  }

  if (list.value === 'here')
    // the latest arrival first, as that is who someone looks for right after scanning
    return [...summary.value.here].sort((a, b) =>
      (b.hereSince ?? '').localeCompare(a.hereSince ?? ''),
    )

  return getAttendanceGuestsSorted(summary.value.expected)
})
const guestsDeclined = computed(() =>
  guests.value.filter(
    (guest) => !guest.isHere && guest.feedback === InvitationFeedback.Canceled,
  ),
)
const getAttendanceGuestsSorted = (guestList: AttendanceGuest[]) =>
  [...guestList].sort((a, b) => a.name.localeCompare(b.name))
const emptyText = computed(() => {
  if (search.value) return t('emptySearch')

  return list.value === 'here' ? t('emptyHere') : t('emptyExpected')
})
const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
const getGuestDetail = (guest: AttendanceGuest) => {
  const reply =
    guest.feedback === InvitationFeedback.Accepted
      ? t('feedbackAccepted')
      : guest.feedback === InvitationFeedback.Canceled
        ? t('feedbackCanceled')
        : t('feedbackNone')

  return guest.companionCount
    ? t('detailCompanions', { count: guest.companionCount, reply })
    : reply
}

// guest drawer
const { attendanceTagWrite, isNfcSupported } = useAttendanceTag()
const isDrawerOpen = ref(false)
const isActing = ref(false)
const guestSelectedRowId = ref<string>()
const guestSelected = computed(() =>
  guests.value.find((guest) => guest.rowId === guestSelectedRowId.value),
)
const onGuestOpen = (guest: AttendanceGuest) => {
  guestSelectedRowId.value = guest.rowId
  isDrawerOpen.value = true
}
// the drawer stays open while an action runs, and closes once it completed
const onAction = async (action: () => Promise<boolean>) => {
  isActing.value = true

  try {
    if (await action()) isDrawerOpen.value = false
  } finally {
    isActing.value = false
  }
}
const onCheckIn = (guest: AttendanceGuest, isTagWritten = false) =>
  onAction(async () => {
    const attendanceRowId = await checkIn(guest, t('errorCheckIn'))
    if (!attendanceRowId) return false

    toast.success(t('checkedIn', { name: guest.name }), {
      action: {
        label: t('undo'),
        onClick: () => checkOut(attendanceRowId, t('errorCheckOut')),
      },
    })

    return isTagWritten ? await attendanceTagWrite(attendanceRowId) : true
  })
const onCheckOut = (guest: AttendanceGuest) =>
  onAction(async () => {
    if (
      !guest.attendance ||
      !(await checkOut(guest.attendance.rowId, t('errorCheckOut')))
    )
      return false

    toast.success(t('checkedOut', { name: guest.name }))

    return true
  })
const onTagWrite = (guest: AttendanceGuest) =>
  onAction(async () =>
    guest.attendance ? await attendanceTagWrite(guest.attendance.rowId) : false,
  )
</script>

<i18n lang="yaml">
de:
  checkedIn: '{name} ist eingecheckt'
  checkedOut: '{name} ist ausgecheckt'
  checkIn: Einchecken
  checkInTagWrite: Einchecken und Tag schreiben
  checkOut: Auschecken
  companionCount: Inklusive {count} Begleitperson | Inklusive {count} Begleitpersonen
  detailCompanions: '{reply} · +{count}'
  drawerDescription: Aktionen für diesen Gast
  emptyExpected: Alle sind da.
  emptyHere: Noch ist niemand da.
  emptySearch: Kein Gast passt zu Deiner Suche.
  errorCheckIn: Der Gast konnte nicht eingecheckt werden.
  errorCheckOut: Der Gast konnte nicht ausgecheckt werden.
  errorEventMissing: Diese Veranstaltung ist nicht verfügbar. Wenn Dir jemand einen Link geschickt hat, frage nach einem neuen.
  errorPermissionDenied: Nur wer diese Veranstaltung organisiert, kann diese Seite öffnen. Wenn es Deine Veranstaltung ist, melde Dich mit dem Konto an, mit dem Du sie erstellt hast.
  expected: Erwartet · {count}
  feedbackAccepted: Kommt
  feedbackCanceled: Abgesagt
  feedbackNone: Noch keine Antwort
  guestOpen: '{name} öffnen'
  headcount: '{here} von {total} da'
  headcountTitle: Anwesende Gäste
  here: Da seit
  hereCount: Da · {count}
  listLabel: Gästeliste
  scan: Ticket scannen
  search: Gast finden
  tagWrite: Tag schreiben
  title: Check-in
  undo: Rückgängig
en:
  checkedIn: '{name} is checked in'
  checkedOut: '{name} is checked out'
  checkIn: Check in
  checkInTagWrite: Check in and write tag
  checkOut: Check out
  companionCount: Including {count} companion | Including {count} companions
  detailCompanions: '{reply} · +{count}'
  drawerDescription: Actions for this guest
  emptyExpected: Everyone is here.
  emptyHere: Nobody is here yet.
  emptySearch: No guest matches your search.
  errorCheckIn: Failed to check the guest in.
  errorCheckOut: Failed to check the guest out.
  errorEventMissing: This event isn't available. If someone sent you a link, ask them for a new one.
  errorPermissionDenied: Only the organizer of this event can open this page. If it's your event, sign in with the account that created it.
  expected: Expected · {count}
  feedbackAccepted: Going
  feedbackCanceled: Declined
  feedbackNone: No reply yet
  guestOpen: 'Open {name}'
  headcount: '{here} of {total} here'
  headcountTitle: Guests here
  here: Here since
  hereCount: Here · {count}
  listLabel: Guest list
  scan: Scan ticket
  search: Find a guest
  tagWrite: Write tag
  title: Check in
  undo: Undo
</i18n>
