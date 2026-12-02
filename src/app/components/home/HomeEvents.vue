<template>
  <div
    v-if="eventsInvited.length || eventsWeek.length"
    class="flex flex-col gap-10"
  >
    <section
      v-if="eventsInvited.length"
      :aria-labelledby="templateIdInvitations"
      class="flex flex-col gap-2"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 :id="templateIdInvitations" class="py-1 text-title3 text-balance">
          {{ t('invitationsTitle') }}
        </h2>
        <AppLink
          class="text-body-small text-link hover:text-link-hover"
          :to="localePath('guest')"
        >
          {{ t('seeAll') }}
        </AppLink>
      </div>
      <p v-if="countAwaitingReply" class="text-body-small text-fg-2">
        {{ t('invitationsAwaitingReply', countAwaitingReply) }}
      </p>
      <EventList :events="eventsInvited" />
      <AppAlert>
        <AppLink
          class="text-body-small text-link underline"
          :to="localePath('account-create')"
        >
          {{ t('invitationsNote') }}
        </AppLink>
      </AppAlert>
    </section>
    <section
      v-if="eventsWeek.length"
      :aria-labelledby="templateIdWeek"
      class="flex flex-col gap-2"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 :id="templateIdWeek" class="py-1 text-title3 text-balance">
          {{ t('weekTitle') }}
        </h2>
        <AppLink
          class="text-body-small text-link hover:text-link-hover"
          :to="localePath('discover')"
        >
          {{ t('seeAll') }}
        </AppLink>
      </div>
      <EventList :events="eventsWeek" />
      <AppLink
        class="text-body-small text-link hover:text-link-hover"
        :to="isApp ? localePath('account-create') : localePath('docs-app')"
      >
        {{ isApp ? t('picksApp') : t('picksWeb') }}
      </AppLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { graphql } from '~~/gql/generated'

const COUNT_INVITED = 3
const COUNT_WEEK = 5

const queryHomeEventListInvited = graphql(`
  query HomeEventListInvited($first: Int!) {
    allEvents(
      condition: { hasEnded: false, isInvited: true }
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
            feedback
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
      }
    }
  }
`)
const queryHomeEventListWeek = graphql(`
  query HomeEventListWeek($first: Int!) {
    allEvents(
      condition: { hasEnded: false }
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
      }
    }
  }
`)

const { t } = useI18n()
const localePath = useLocalePath()
const { isApp } = usePlatform()
const templateIdInvitations = useId()
const templateIdWeek = useId()

// api data
const invitedQuery = useApiQuery({
  query: queryHomeEventListInvited,
  variables: { first: COUNT_INVITED },
})
// asks for as many extra events as the invitations can take away
const weekQuery = useApiQuery({
  query: queryHomeEventListWeek,
  variables: { first: COUNT_WEEK + COUNT_INVITED },
})
await useApiData([invitedQuery, weekQuery])

// computations
const eventsInvited = computed(
  () => invitedQuery.data.value?.allEvents?.nodes ?? [],
)
const countAwaitingReply = computed(
  () =>
    eventsInvited.value.filter(
      (event) => event.guestsByEventId.nodes[0]?.feedback === null,
    ).length,
)
const eventsWeek = computed(() => {
  const rowIdsInvited = new Set(eventsInvited.value.map(({ rowId }) => rowId))

  return (weekQuery.data.value?.allEvents?.nodes ?? [])
    .filter(({ rowId }) => !rowIdsInvited.has(rowId))
    .slice(0, COUNT_WEEK)
})
</script>

<i18n lang="yaml">
de:
  invitationsAwaitingReply: Eine Einladung wartet auf Deine Antwort | {count} Einladungen warten auf Deine Antwort
  invitationsNote: Deine Einladungen sind nur auf diesem Gerät gespeichert. Erstelle ein Konto, um sie zu behalten.
  invitationsTitle: Deine Einladungen
  picksApp: Erstelle ein Konto für Veranstaltungstipps, die zu Dir passen
  picksWeb: Hol Dir die App für Veranstaltungstipps, die zu Dir passen
  seeAll: Alle ansehen
  weekTitle: Demnächst
en:
  invitationsAwaitingReply: 1 invitation awaits your reply | {count} invitations await your reply
  invitationsNote: Your invitations are only saved on this device. Create an account to keep them.
  invitationsTitle: Your invitations
  picksApp: Create an account for event picks that match you
  picksWeb: Get event picks that match you in the app
  seeAll: See all
  weekTitle: Upcoming
</i18n>
