<template>
  <div class="flex flex-1 flex-col gap-4">
    <EventCategoryBrowse v-if="!searchQueryVariable" v-model="categoryIds" />
    <LoaderError
      v-if="errorMessages.length"
      :messages="errorMessages"
      @retry="retry"
    />
    <EventList
      v-if="events?.length || isLoading || !errorMessages.length"
      :events
      :has-next-page="pageInfo?.hasNextPage"
      :is-loading="isLoading"
      :is-map-visible="isMapVisible"
      @load-more="loadMore"
    >
      <template #empty>
        <AppEmptyState
          v-if="searchQueryVariable"
          :description="t('searchEmptyDescription')"
          :title="t('searchEmptyTitle', { query: searchQueryVariable })"
        >
          <template #icon><AppIconMagnifyingGlass /></template>
          <AppButton
            :aria-label="t('searchClear')"
            @click="searchQuery = undefined"
          >
            {{ t('searchClear') }}
          </AppButton>
        </AppEmptyState>
        <AppEmptyState
          v-else-if="categoryIds.length"
          :description="t('categoryEmptyDescription')"
          :title="t('categoryEmptyTitle')"
        >
          <template #icon><AppIconCalendar /></template>
          <AppButton :aria-label="t('categoryClear')" @click="categoryIds = []">
            {{ t('categoryClear') }}
          </AppButton>
        </AppEmptyState>
        <AppEmptyState
          v-else
          :description="t('emptyDescription')"
          :title="t('emptyTitle')"
        >
          <template #icon><AppIconCalendar /></template>
          <AppButton
            :aria-label="t('emptyCreate')"
            :to="localePath('event-create')"
          >
            {{ t('emptyCreate') }}
          </AppButton>
          <AppButton
            :aria-label="t('emptyHunt')"
            :to="localePath('event-ingest-image')"
            variant="secondary"
          >
            {{ t('emptyHunt') }}
          </AppButton>
        </AppEmptyState>
      </template>
    </EventList>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'

import { graphql } from '~~/gql/generated'

const queryEventList = graphql(`
  query EventList($after: Cursor, $categoryIds: [UUID!], $first: Int!) {
    allEvents(
      after: $after
      condition: { categoryIds: $categoryIds, hasEnded: false }
      first: $first
      orderBy: START_ASC
    ) {
      nodes {
        accountByCreatedBy {
          id
          rowId
          username
        }
        addressByAddressId {
          city
          id
          location {
            latitude
            longitude
          }
          rowId
        }
        eventCategoryMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
          nodes {
            eventCategoryByCategoryId {
              id
              name
            }
            id
          }
        }
        eventFavoritesByEventId(first: 1) {
          nodes {
            id
            createdBy
            rowId
          }
        }
        eventFormatMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
          nodes {
            eventFormatByFormatId {
              id
              name
            }
            id
          }
        }
        eventUploadsByEventId {
          nodes {
            id
            isHeaderImage
            rowId
            uploadByUploadId {
              id
              rowId
              storageKey
            }
          }
        }
        guestCountAccepted
        guestsByEventId(first: 1) {
          nodes {
            contactByContactId {
              accountId
              id
              rowId
            }
            id
            rowId
          }
        }
        id
        isInPerson
        name
        rowId
        slug
        start
        timeZone
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
`)
const queryEventSearch = graphql(`
  query EventSearch($after: Cursor, $first: Int, $query: String) {
    eventSearch(after: $after, first: $first, query: $query) {
      nodes {
        accountByCreatedBy {
          id
          rowId
          username
        }
        addressByAddressId {
          city
          id
          location {
            latitude
            longitude
          }
          rowId
        }
        eventCategoryMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
          nodes {
            eventCategoryByCategoryId {
              id
              name
            }
            id
          }
        }
        eventFavoritesByEventId(first: 1) {
          nodes {
            createdBy
            id
            rowId
          }
        }
        eventFormatMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
          nodes {
            eventFormatByFormatId {
              id
              name
            }
            id
          }
        }
        eventUploadsByEventId {
          nodes {
            id
            isHeaderImage
            rowId
            uploadByUploadId {
              id
              rowId
              storageKey
            }
          }
        }
        guestCountAccepted
        guestsByEventId(first: 1) {
          nodes {
            contactByContactId {
              accountId
              id
              rowId
            }
            id
            rowId
          }
        }
        id
        isInPerson
        name
        rowId
        slug
        start
        timeZone
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
`)

const searchQuery = defineModel<string>('searchQuery')

const { t } = useI18n()
const localePath = useLocalePath()
const isMapVisible = useEventMapVisible()

const categoryIds = ref<string[]>([])
const allEventsQueryAfter = ref<string | null>()
// `flush: 'sync'` for the same reason as the search cursor below
watch(
  categoryIds,
  () => {
    allEventsQueryAfter.value = undefined
  },
  { flush: 'sync' },
)
const allEventsQuery = useApiQuery({
  query: queryEventList,
  variables: computed(() => ({
    after: allEventsQueryAfter.value,
    categoryIds: categoryIds.value,
    first: ITEMS_PER_PAGE,
  })),
})

const searchQueryDebounced = refDebounced(searchQuery, 300)
// `eventSearch` already matches by prefix (so partial words work while
// typing) and falls back to typo-tolerant matching on the name, so the raw
// trimmed input is passed through as-is.
const searchQueryVariable = computed(() => searchQueryDebounced.value?.trim())
const searchResultsQueryAfter = ref<string | null>()
// `flush: 'sync'` so the cursor is already cleared by the time the reactive
// `variables` computed below is next read, otherwise `searchResultsQuery`
// would refetch with the old cursor and the new query, skipping that query's
// first page.
watch(
  searchQueryVariable,
  () => {
    searchResultsQueryAfter.value = undefined
  },
  { flush: 'sync' },
)
const searchResultsQuery = useApiQuery({
  query: queryEventSearch,
  variables: computed(() => ({
    after: searchResultsQueryAfter.value,
    query: searchQueryVariable.value,
    first: ITEMS_PER_PAGE,
  })),
  pause: computed(() => !searchQueryVariable.value),
})
const query = computed(() =>
  searchQueryVariable.value ? searchResultsQuery : allEventsQuery,
)
// Both queries are passed here (rather than just `query.value` at setup
// time) so `api.value.data`/`pageInfo` keep reflecting whichever one is
// currently active.
const api = await useApiData([allEventsQuery, searchResultsQuery])
const errorMessages = computed(() => getCombinedErrorMessages(api.value.errors))
const isLoading = computed(() => api.value.isFetching)
const retry = () => {
  allEventsQuery.executeQuery({ requestPolicy: 'network-only' })
  if (searchQueryVariable.value)
    searchResultsQuery.executeQuery({ requestPolicy: 'network-only' })
}
const pageInfo = computed(() =>
  searchQueryVariable.value
    ? api.value.data.eventSearch?.pageInfo
    : api.value.data.allEvents?.pageInfo,
)
const events = computed(() => {
  if (!query.value.data.value) return

  if ('allEvents' in query.value.data.value) {
    return query.value.data.value.allEvents?.nodes
  }

  if ('eventSearch' in query.value.data.value) {
    return query.value.data.value.eventSearch?.nodes
  }

  return undefined
})

const loadMore = () => {
  if (!query.value.data.value) return

  if ('allEvents' in query.value.data.value) {
    allEventsQueryAfter.value =
      query.value.data.value?.allEvents?.pageInfo.endCursor
  }

  if ('eventSearch' in query.value.data.value) {
    searchResultsQueryAfter.value =
      query.value.data.value?.eventSearch?.pageInfo.endCursor
  }
}
</script>

<i18n lang="yaml">
de:
  categoryClear: Kategorien zurücksetzen
  categoryEmptyDescription: Wähle weitere Kategorien aus oder setze die Auswahl zurück, um alle bevorstehenden Veranstaltungen zu sehen.
  categoryEmptyTitle: Keine bevorstehenden Veranstaltungen in diesen Kategorien
  emptyCreate: Veranstaltung planen
  emptyDescription: 'Sei die erste Person: Plane Deine eigene Veranstaltung oder schick uns eine, die Du auf einem Plakat entdeckt hast.'
  emptyHunt: Plakat jagen
  emptyTitle: Noch keine bevorstehenden Veranstaltungen
  searchClear: Suche zurücksetzen
  searchEmptyDescription: Prüfe die Schreibweise oder versuche ein allgemeineres Wort, zum Beispiel eine Stadt oder eine Kategorie.
  searchEmptyTitle: Nichts passt zu „{query}“
en:
  categoryClear: Clear categories
  categoryEmptyDescription: Select more categories or clear the selection to see all upcoming events.
  categoryEmptyTitle: No upcoming events in these categories
  emptyCreate: Plan an event
  emptyDescription: 'Be the first: plan your own event, or send us one you spotted on a poster.'
  emptyHunt: Hunt a poster
  emptyTitle: No upcoming events yet
  searchClear: Clear search
  searchEmptyDescription: Check the spelling or try a broader word, like a city or a category.
  searchEmptyTitle: Nothing matches "{query}"
</i18n>
