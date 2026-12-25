<template>
  <div class="flex flex-col gap-4">
    <p v-if="!isSignedIn" class="text-caption text-fg-2">
      <i18n-t keypath="signedOutHint">
        <template #link>
          <AppLink is-underlined :to="localePath('session-create')">
            {{ t('signedOutHintLink') }}
          </AppLink>
        </template>
      </i18n-t>
    </p>
    <LoaderError
      v-if="errorMessages.length"
      :messages="errorMessages"
      @retry="retry"
    />
    <AppList v-if="accounts?.length">
      <AppListItem v-for="account in accounts" :key="account.rowId">
        <AccountCard :account />
      </AppListItem>
    </AppList>
    <AppEmptyState
      v-else-if="!searchQueryDebouncedTrimmed"
      :description="t('emptyDescription')"
      :title="t('emptyTitle')"
    >
      <template #icon><AppIconMagnifyingGlass /></template>
    </AppEmptyState>
    <AppEmptyState
      v-else-if="!api.isFetching && !errorMessages.length"
      :description="t('noMatchDescription')"
      :title="t('noMatchTitle', { query: searchQueryDebouncedTrimmed })"
    />
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'

import { graphql } from '~~/gql/generated'

// api data
const queryAccountSearch = graphql(`
  query AccountSearch($after: Cursor, $first: Int, $query: String) {
    accountSearch(after: $after, first: $first, query: $query) {
      nodes {
        displayName
        id
        rowId
        username
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`)
const after = ref<string | null>()
const searchQuery = defineModel<string>('searchQuery')
const searchQueryDebounced = refDebounced(searchQuery, 300)
const searchQueryDebouncedTrimmed = computed(
  () => searchQueryDebounced.value?.trim() ?? '',
)
watch(searchQueryDebouncedTrimmed, () => {
  after.value = undefined
})
const accountSearchQuery = useApiQuery({
  query: queryAccountSearch,
  // An empty query matches every username (see `account_search`), so the
  // query is paused instead of running against the full directory before
  // anything has been typed.
  pause: computed(() => !searchQueryDebouncedTrimmed.value),
  variables: computed(() => ({
    after: after.value,
    first: ITEMS_PER_PAGE_LARGE,
    query: searchQueryDebouncedTrimmed.value,
  })),
})
const api = await useApiData([accountSearchQuery])
const accounts = computed(() => api.value.data.accountSearch?.nodes)
const errorMessages = computed(() => getCombinedErrorMessages(api.value.errors))
const retry = () =>
  accountSearchQuery.executeQuery({ requestPolicy: 'network-only' })

// template
const { t } = useI18n()
const localePath = useLocalePath()
const authentication = useAuthentication()
const isSignedIn = computed(() => authentication.value.isSignedIn)
useInfiniteScroll({
  loadMore: () => {
    after.value = api.value.data.accountSearch?.pageInfo.endCursor
  },
  canLoadMore: computed(
    () => !!api.value.data.accountSearch?.pageInfo.hasNextPage,
  ),
})
</script>

<i18n lang="yaml">
de:
  emptyDescription: Suche nach dem Nutzernamen, um Bekannte und Veranstaltende zu finden.
  emptyTitle: Personen finden
  noMatchDescription: Prüfe die Schreibweise und lass das {'@'} weg.
  noMatchTitle: Niemand passt zu „{query}“
  signedOutHint: Ohne Anmeldung findest Du nur Personen, die sich auffindbar gemacht haben. {link}, um alle zu finden.
  signedOutHintLink: Melde Dich an
en:
  emptyDescription: Search by username to find friends and organizers.
  emptyTitle: Find people
  noMatchDescription: Check the spelling and leave out the {'@'}.
  noMatchTitle: 'No one matches "{query}"'
  signedOutHint: Signed out, you only find people who made themselves findable. {link} to find everyone.
  signedOutHintLink: Sign in
</i18n>
