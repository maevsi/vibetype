<template>
  <Loader :api>
    <div class="flex flex-col gap-4">
      <div class="flex flex-col items-center gap-1">
        <p v-if="event.guestCountMaximum" class="text-center text-fg-2">
          {{
            t('guestsUsed', {
              amountCurrent: event.guestCount,
              amountMaximum: event.guestCountMaximum,
            })
          }}
        </p>
        <p v-if="guestsRequestingCount" class="text-center text-fg-2">
          {{ t('companionRequestsPending', guestsRequestingCount) }}
        </p>
        <div
          v-if="isGuestLimitReached"
          class="text-center text-body-small text-fg-2"
        >
          {{ t('guestLimitReached') }}
          <AppLink
            v-if="event.accountByCreatedBy?.username"
            :aria-label="t('guestLimitRaise')"
            is-underlined
            :to="
              localePath({
                name: 'event-edit-username-event_name',
                params: {
                  event_name: event.slug,
                  username: event.accountByCreatedBy.username,
                },
              })
            "
          >
            {{ t('guestLimitRaise') }}
          </AppLink>
        </div>
      </div>
      <AppLoaderProgress
        v-if="!isComplete"
        :count="guests.length"
        :total="api.data.allGuests?.totalCount ?? 0"
      />
      <template v-else-if="event && guests.length">
        <div class="flex flex-col gap-3 rounded-xl bg-surface-raised p-4">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-headline font-semibold">
              {{
                t('summaryInvited', {
                  invited: guestsInvitedCount,
                  total: guests.length,
                })
              }}
            </span>
            <span class="text-fg-2">
              {{
                guestsUninvitedCount
                  ? t('summaryToGo', { count: guestsUninvitedCount })
                  : t('summaryEveryone')
              }}
            </span>
          </div>
          <div
            :aria-label="summaryLabel"
            class="flex h-2 gap-0.5 overflow-hidden rounded-full bg-line"
            role="img"
          >
            <div
              v-if="guestsAcceptedCount"
              class="bg-action-primary"
              :style="{ width: getSummaryWidth(guestsAcceptedCount) }"
            />
            <div
              v-if="guestsWaitingCount"
              class="bg-info"
              :style="{ width: getSummaryWidth(guestsWaitingCount) }"
            />
            <div
              v-if="guestsCanceledCount"
              class="bg-error"
              :style="{ width: getSummaryWidth(guestsCanceledCount) }"
            />
          </div>
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-body-small text-fg-2">
            <span class="inline-flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-action-primary" />
              {{ t('summaryAccepted', { count: guestsAcceptedCount }) }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-info" />
              {{ t('summaryWaiting', { count: guestsWaitingCount }) }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-error" />
              {{ t('summaryCanceled', { count: guestsCanceledCount }) }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="size-2 rounded-full border border-fg-2" />
              {{ t('summaryUninvited', { count: guestsUninvitedCount }) }}
            </span>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <div class="min-w-0 flex-1">
            <AppInputSearch v-model="searchString" class="h-12" />
          </div>
          <AppButton
            :aria-label="t('guestAdd')"
            class="shrink-0"
            :disabled="isGuestLimitReached"
            size="icon"
            @click="add()"
          >
            <AppIconPlus />
          </AppButton>
        </div>
        <div
          :aria-label="t('statusFilter')"
          class="flex flex-wrap gap-2"
          role="group"
        >
          <AppButton
            v-for="filter in statusFilters"
            :key="filter.value"
            :aria-label="`${filter.label} ${filter.count}`"
            :aria-pressed="statusFilter === filter.value"
            size="small"
            :variant="statusFilter === filter.value ? 'primary' : 'secondary'"
            @click="statusFilter = filter.value"
          >
            {{ filter.label }}
            <span class="tabular-nums opacity-70">{{ filter.count }}</span>
          </AppButton>
        </div>
        <GuestListActions
          v-if="isSelectionEnabled && guestsSelected.length"
          :guests="guestsSelected"
        />
        <template v-if="guestsFiltered.length">
          <AppSelectionItem v-if="isSelectionEnabled" class="items-center px-2">
            <template #control="ariaAttributes">
              <Checkbox
                v-bind="ariaAttributes"
                :model-value="
                  guestsSelected.length === guestsFiltered.length
                    ? true
                    : guestsSelected.length
                      ? 'indeterminate'
                      : false
                "
                @update:model-value="selectAll($event === true)"
              />
            </template>
            <span class="text-body-small text-fg-2">
              {{ t('guestSelectAll', { count: guestsFiltered.length }) }}
            </span>
          </AppSelectionItem>
          <AppList>
            <GuestListItem
              v-for="guest in guestsRendered"
              :key="guest.rowId"
              :event
              :guest
              :selected="guestRowIdsSelected.includes(guest.rowId)"
              @update:selected="select(guest.rowId, $event)"
            />
          </AppList>
          <div
            v-if="guestsRendered.length < guestsFiltered.length"
            :key="limit"
            ref="sentinel"
          />
        </template>
        <AppEmptyState
          v-else
          :description="t('guestNoneFilteredDescription')"
          :title="t('guestNoneFilteredTitle')"
        >
          <AppButton :aria-label="t('guestShowAll')" @click="showAll">
            {{ t('guestShowAll') }}
          </AppButton>
        </AppEmptyState>
      </template>
      <div v-else class="flex flex-col items-center gap-2">
        <AppEmptyState
          class="w-full"
          :description="t('guestNoneDescription')"
          :title="t('guestNoneTitle')"
        >
          <template #icon><AppIconUserPlus /></template>
          <AppButton :aria-label="t('guestAdd')" @click="add()">
            {{ t('guestAdd') }}
            <template #prefix>
              <AppIconPlus />
            </template>
          </AppButton>
        </AppEmptyState>
        <p class="text-body-small text-fg-2">
          {{ t('hintInviteSelf') }}
        </p>
      </div>
      <AppDrawer
        v-model="isDrawerGuestOpen"
        class="sm:max-w-lg"
        direction="right"
        @close="onDrawerGuestClose"
      >
        <FormGuest
          :event
          :guest-contact-ids-existing="guests.map((i) => i.contactId)"
          @submit-success="onDrawerGuestClose"
        />
        <template #title>
          {{ t('contactSelect') }}
        </template>
        <template #description>
          {{ t('contactSelectDescription') }}
        </template>
      </AppDrawer>
    </div>
  </Loader>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'

import { graphql } from '~~/gql/generated'
import type { Event } from '~~/gql/generated/graphcache'
import { InvitationFeedback } from '~~/gql/generated/graphcache'
import type {
  AllGuestsQueryVariables,
  EventItemFragment,
  GuestItemFragment,
} from '~~/gql/generated/graphql'
import {
  getContactItem,
  getContactSearchText,
  getContactSortKey,
  isSearchTextMatch,
} from '~~/shared/utils/contact'
import { getGuestItem, getGuestStatus } from '~~/shared/utils/guest'

const { event } = defineProps<{
  event: Pick<
    EventItemFragment,
    | 'accountByCreatedBy'
    | 'createdBy'
    | 'guestCountMaximum'
    | 'name'
    | 'publishedAt'
    | 'rowId'
    | 'slug'
    | 'start'
    | 'timeZone'
  > &
    Pick<Event, 'guestCount' | 'invitationText'>
}>()

const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const isSelectionEnabled = useFeatureFlags().isFeatureEnabled('guest-selection')
const { t } = useI18n()

// data
const after = ref<string | null>()
// the filter lives in the URL as `?status`, so returning from a contact edit,
// a reload, or a shared link keeps it; unknown values fall back to all
const STATUS_FILTER_VALUES: string[] = [
  'uninvited',
  'invited',
  InvitationFeedback.Accepted,
  InvitationFeedback.Canceled,
]
const statusFilter = computed({
  get: () => {
    const value = route.query.status

    return (
      STATUS_FILTER_VALUES.find(
        (filter) =>
          typeof value === 'string' &&
          filter.toLowerCase() === value.toLowerCase(),
      ) ?? 'all'
    )
  },
  set: (value: string) => {
    const { status: _status, ...queryRest } = route.query
    router.replace({
      query:
        value === 'all'
          ? queryRest
          : { ...queryRest, status: value.toLowerCase() },
    })
  },
})
const guestRowIdsSelected = ref<string[]>([])
const isDrawerGuestOpen = ref<boolean>()
// the search lives in the URL as `?search` for the same reasons as the filter
const searchString = ref(
  typeof route.query.search === 'string' ? route.query.search : '',
)
const searchStringDebounced = refDebounced(searchString, 200)

// api data
const guestsQuery = useApiQuery({
  query: graphql(`
    query AllGuests($after: Cursor, $eventId: UUID!, $first: Int!) {
      allGuests(
        after: $after
        condition: { eventId: $eventId }
        first: $first
      ) {
        nodes {
          ...GuestItem
        }
        pageInfo {
          hasNextPage
          endCursor
        }
        totalCount
      }
    }
  `),
  variables: computed<AllGuestsQueryVariables>(() => ({
    after: after.value,
    eventId: event.rowId,
    first: ITEMS_PER_PAGE_COMPLETE,
  })),
})
const api = await useApiData([guestsQuery])

// methods
const showAll = () => {
  searchString.value = ''
  statusFilter.value = 'all'
}
const add = () => {
  guestsQuery.pause()
  isDrawerGuestOpen.value = true
}
const onDrawerGuestClose = () => {
  isDrawerGuestOpen.value = false
  after.value = undefined
  guestsQuery.resume()
}
const isStatusFilterMatch = (
  guest: Pick<GuestItemFragment, 'feedback' | 'feedbackOverride' | 'invitedAt'>,
  filter: string,
) => filter === 'all' || getGuestStatus(guest) === filter
const select = (guestRowId: string, isSelected?: boolean) => {
  guestRowIdsSelected.value = isSelected
    ? [...guestRowIdsSelected.value, guestRowId]
    : guestRowIdsSelected.value.filter((rowId) => rowId !== guestRowId)
}
const selectAll = (isSelected: boolean) => {
  guestRowIdsSelected.value = isSelected
    ? guestsFiltered.value.map((guest) => guest.rowId)
    : []
}

// computations
const getGuestContactSortKey = (
  guest: Pick<GuestItemFragment, 'contactByContactId'>,
) => {
  const contact = getContactItem(guest.contactByContactId)
  return contact ? getContactSortKey(contact) : ''
}
const guests = computed(
  () =>
    api.value.data.allGuests?.nodes
      .map((x) => getGuestItem(x))
      .filter(isNeitherNullNorUndefined)
      .sort((a, b) =>
        getGuestContactSortKey(a).localeCompare(getGuestContactSortKey(b)),
      ) || [],
)
// the search text is built once per data change instead of once per keystroke
const guestsIndexed = computed(() =>
  guests.value.map((guest) => {
    const contact = getContactItem(guest.contactByContactId)
    return { guest, searchText: contact ? getContactSearchText(contact) : '' }
  }),
)
// the counts follow the search, so each one tells how many guests its filter would show
const guestsSearched = computed(() =>
  searchStringDebounced.value.trim()
    ? guestsIndexed.value
        .filter(({ searchText }) =>
          isSearchTextMatch(searchText, searchStringDebounced.value),
        )
        .map(({ guest }) => guest)
    : guests.value,
)
const statusFilters = computed(() =>
  [
    { label: t('statusFilterAll'), value: 'all' },
    { label: t('statusFilterUninvited'), value: 'uninvited' },
    { label: t('statusFilterInvited'), value: 'invited' },
    { label: t('statusFilterAccepted'), value: InvitationFeedback.Accepted },
    { label: t('statusFilterCanceled'), value: InvitationFeedback.Canceled },
  ].map((filter) => ({
    ...filter,
    count: guestsSearched.value.filter((guest) =>
      isStatusFilterMatch(guest, filter.value),
    ).length,
  })),
)
const guestsFiltered = computed(() =>
  guestsSearched.value.filter((guest) =>
    isStatusFilterMatch(guest, statusFilter.value),
  ),
)
const { limit, sentinel } = useRenderLimit([
  searchStringDebounced,
  statusFilter,
])
const guestsRendered = computed(() =>
  guestsFiltered.value.slice(0, limit.value),
)
const isGuestLimitReached = computed(() =>
  event.guestCountMaximum ? event.guestCount >= event.guestCountMaximum : false,
)
const getGuestStatusCount = (status: ReturnType<typeof getGuestStatus>) =>
  guests.value.filter((guest) => getGuestStatus(guest) === status).length
const guestsAcceptedCount = computed(() =>
  getGuestStatusCount(InvitationFeedback.Accepted),
)
const guestsCanceledCount = computed(() =>
  getGuestStatusCount(InvitationFeedback.Canceled),
)
const guestsUninvitedCount = computed(() => getGuestStatusCount('uninvited'))
const guestsWaitingCount = computed(() => getGuestStatusCount('invited'))
const guestsInvitedCount = computed(
  () => guests.value.length - guestsUninvitedCount.value,
)
const getSummaryWidth = (count: number) =>
  `${(count / guests.value.length) * 100}%`
const summaryLabel = computed(() =>
  [
    t('summaryAccepted', { count: guestsAcceptedCount.value }),
    t('summaryWaiting', { count: guestsWaitingCount.value }),
    t('summaryCanceled', { count: guestsCanceledCount.value }),
    t('summaryUninvited', { count: guestsUninvitedCount.value }),
  ].join(', '),
)
const guestsRequestingCount = computed(
  () =>
    guests.value.filter((guest) => guest.companionCountRequested !== null)
      .length,
)
// guests hidden by the search or filter stay out, so an action never touches a guest that is not visible
const guestsSelected = computed(() =>
  guestsFiltered.value.filter((guest) =>
    guestRowIdsSelected.value.includes(guest.rowId),
  ),
)

// lifecycle
// written from the debounced value, so typing replaces the URL once per pause
// instead of once per keystroke
watch(searchStringDebounced, (search) => {
  const { search: _search, ...queryRest } = route.query

  router.replace({
    query: search.trim() ? { ...queryRest, search } : queryRest,
  })
})
// Sorting, searching, filtering and counting happen in the client, which needs every page to be complete.
const isComplete = usePagesAll(after, () => api.value.data.allGuests?.pageInfo)
useRowHighlight('guest', isComplete, (rowId) => {
  const index = guestsFiltered.value.findIndex((guest) => guest.rowId === rowId)
  if (index >= limit.value) limit.value = index + 1
})
</script>

<i18n lang="yaml">
de:
  companionRequestsPending: 'Eine Anfrage für weitere Gäste wartet auf Deine Antwort. | {count} Anfragen für weitere Gäste warten auf Deine Antwort.'
  contactSelect: Kontakt auswählen
  contactSelectDescription: Durchsuche Dein Kontaktbuch und wähle die Personen aus, die Du einladen möchtest.
  guestAdd: Gäste hinzufügen
  guestLimitRaise: Limit erhöhen
  guestLimitReached: Alle Plätze sind belegt. Erhöhe das Limit in den Veranstaltungseinstellungen, um mehr Personen einzuladen.
  guestNoneDescription: Lade Personen aus Deinem Kontaktbuch, per Nutzername oder per E-Mail-Adresse ein. Alle Gäste bekommen einen persönlichen Einladungslink.
  guestNoneFilteredDescription: Versuche es mit einem anderen Namen oder einem anderen Status.
  guestNoneFilteredTitle: Keine passenden Gäste
  guestNoneTitle: Noch keine Gäste
  guestSelectAll: Alle angezeigten auswählen ({count})
  guestShowAll: Alle Gäste anzeigen
  guestsUsed: 'Belegte Plätze: {amountCurrent} / {amountMaximum}'
  hintInviteSelf: 'Tipp: Lade Dich zuerst selbst ein, um zu sehen, was Deine Gäste bekommen.'
  statusFilter: Nach Status filtern
  statusFilterAccepted: Zugesagt
  statusFilterAll: Alle
  statusFilterCanceled: Abgesagt
  statusFilterInvited: Ausstehend
  statusFilterUninvited: Einzuladen
  summaryAccepted: '{count} zugesagt'
  summaryCanceled: '{count} abgesagt'
  summaryEveryone: Alle sind eingeladen
  summaryInvited: '{invited} von {total} eingeladen'
  summaryToGo: 'noch {count} offen'
  summaryUninvited: '{count} nicht eingeladen'
  summaryWaiting: '{count} ausstehend'
en:
  companionRequestsPending: 'One request for additional guests is waiting for your answer. | {count} requests for additional guests are waiting for your answer.'
  contactSelect: Select Contact
  contactSelectDescription: Search your contact book and select the people you want to invite.
  guestAdd: Add guests
  guestLimitRaise: Raise limit
  guestLimitReached: All seats are taken. Raise the limit in the event settings to invite more people.
  guestNoneDescription: Invite people from your contact book, by username, or by email address. Each guest gets a personal invitation link.
  guestNoneFilteredDescription: Try another name or status filter.
  guestNoneFilteredTitle: No guests match
  guestNoneTitle: No guests yet
  guestSelectAll: Select all shown ({count})
  guestShowAll: Show all guests
  guestsUsed: 'Seats taken: {amountCurrent} / {amountMaximum}'
  hintInviteSelf: 'Tip: invite yourself first to see what your guests will get.'
  statusFilter: Filter by status
  statusFilterAccepted: Accepted
  statusFilterAll: All
  statusFilterCanceled: Declined
  statusFilterInvited: Waiting
  statusFilterUninvited: To invite
  summaryAccepted: '{count} accepted'
  summaryCanceled: '{count} declined'
  summaryEveryone: Everyone is invited
  summaryInvited: '{invited} of {total} invited'
  summaryToGo: '{count} to go'
  summaryUninvited: '{count} not invited'
  summaryWaiting: '{count} waiting'
</i18n>
