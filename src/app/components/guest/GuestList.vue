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
          <AppButton
            v-if="event.accountByCreatedBy?.username"
            :aria-label="t('guestLimitRaise')"
            :to="
              localePath({
                name: 'event-edit-username-event_name',
                params: {
                  event_name: event.slug,
                  username: event.accountByCreatedBy.username,
                },
              })
            "
            variant="tertiary"
          >
            {{ t('guestLimitRaise') }}
          </AppButton>
        </div>
      </div>
      <AppLoaderProgress
        v-if="!isComplete"
        :count="guests.length"
        :total="api.data.allGuests?.totalCount ?? 0"
      />
      <template v-else-if="event && guests.length">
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
          :aria-label="t('feedbackFilter')"
          class="flex flex-wrap gap-2"
          role="group"
        >
          <AppButton
            v-for="filter in feedbackFilters"
            :key="filter.value"
            :aria-label="`${filter.label} ${filter.count}`"
            :aria-pressed="feedbackFilter === filter.value"
            size="small"
            :variant="feedbackFilter === filter.value ? 'primary' : 'secondary'"
            @click="feedbackFilter = filter.value"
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
import { getGuestFeedback, getGuestItem } from '~~/shared/utils/guest'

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
// the filter lives in the URL as `?feedback`, so returning from a contact edit,
// a reload, or a shared link keeps it; unknown values fall back to all
const FEEDBACK_FILTER_VALUES: string[] = [
  InvitationFeedback.Accepted,
  InvitationFeedback.Canceled,
  'none',
]
const feedbackFilter = computed({
  get: () => {
    const value = route.query.feedback

    return (
      FEEDBACK_FILTER_VALUES.find(
        (filter) =>
          typeof value === 'string' &&
          filter.toLowerCase() === value.toLowerCase(),
      ) ?? 'all'
    )
  },
  set: (value: string) => {
    const { feedback: _feedback, ...queryRest } = route.query
    router.replace({
      query:
        value === 'all'
          ? queryRest
          : { ...queryRest, feedback: value.toLowerCase() },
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
  feedbackFilter.value = 'all'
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
const isFeedbackFilterMatch = (
  guest: Pick<GuestItemFragment, 'feedback' | 'feedbackOverride'>,
  filter: string,
) =>
  filter === 'all' ||
  (filter === 'none'
    ? getGuestFeedback(guest) === null
    : getGuestFeedback(guest) === filter)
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
const feedbackFilters = computed(() =>
  [
    { label: t('feedbackFilterAll'), value: 'all' },
    { label: t('feedbackFilterAccepted'), value: InvitationFeedback.Accepted },
    { label: t('feedbackFilterCanceled'), value: InvitationFeedback.Canceled },
    { label: t('feedbackFilterNone'), value: 'none' },
  ].map((filter) => ({
    ...filter,
    count: guestsSearched.value.filter((guest) =>
      isFeedbackFilterMatch(guest, filter.value),
    ).length,
  })),
)
const guestsFiltered = computed(() =>
  guestsSearched.value.filter((guest) =>
    isFeedbackFilterMatch(guest, feedbackFilter.value),
  ),
)
const { limit, sentinel } = useRenderLimit([
  searchStringDebounced,
  feedbackFilter,
])
const guestsRendered = computed(() =>
  guestsFiltered.value.slice(0, limit.value),
)
const isGuestLimitReached = computed(() =>
  event.guestCountMaximum ? event.guestCount >= event.guestCountMaximum : false,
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
  feedbackFilter: Nach Rückmeldung filtern
  feedbackFilterAccepted: Zugesagt
  feedbackFilterAll: Alle
  feedbackFilterCanceled: Abgesagt
  feedbackFilterNone: Keine Rückmeldung
  guestAdd: Gäste hinzufügen
  guestLimitRaise: Limit erhöhen
  guestLimitReached: Alle Plätze sind belegt. Erhöhe das Limit in den Veranstaltungseinstellungen, um mehr Personen einzuladen.
  guestNoneDescription: Lade Personen aus Deinem Kontaktbuch, per Nutzername oder per E-Mail-Adresse ein. Alle Gäste bekommen einen persönlichen Einladungslink.
  guestNoneFilteredDescription: Versuche es mit einem anderen Namen oder einer anderen Rückmeldung.
  guestNoneFilteredTitle: Keine passenden Gäste
  guestNoneTitle: Noch keine Gäste
  guestSelectAll: Alle angezeigten auswählen ({count})
  guestShowAll: Alle Gäste anzeigen
  guestsUsed: 'Belegte Plätze: {amountCurrent} / {amountMaximum}'
  hintInviteSelf: 'Tipp: Lade Dich zuerst selbst ein, um zu sehen, was Deine Gäste bekommen.'
en:
  companionRequestsPending: 'One request for additional guests is waiting for your answer. | {count} requests for additional guests are waiting for your answer.'
  contactSelect: Select Contact
  contactSelectDescription: Search your contact book and select the people you want to invite.
  feedbackFilter: Filter by response
  feedbackFilterAccepted: Accepted
  feedbackFilterAll: All
  feedbackFilterCanceled: Declined
  feedbackFilterNone: No response
  guestAdd: Add guests
  guestLimitRaise: Raise limit
  guestLimitReached: All seats are taken. Raise the limit in the event settings to invite more people.
  guestNoneDescription: Invite people from your contact book, by username, or by email address. Each guest gets a personal invitation link.
  guestNoneFilteredDescription: Try another name or response filter.
  guestNoneFilteredTitle: No guests match
  guestNoneTitle: No guests yet
  guestSelectAll: Select all shown ({count})
  guestShowAll: Show all guests
  guestsUsed: 'Seats taken: {amountCurrent} / {amountMaximum}'
  hintInviteSelf: 'Tip: invite yourself first to see what your guests will get.'
</i18n>
