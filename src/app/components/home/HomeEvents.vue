<template>
  <!-- the sections below carry the nudges, so the page goal only gets a plain button when none of them shows -->
  <AppButton
    v-if="!eventsInvited.length && !eventsWeek.length && !coordinates"
    :aria-label="isApp ? t('fallbackApp') : t('fallbackWeb')"
    class="w-full"
    :to="isApp ? localePath('account-create') : localePath('docs-app')"
  >
    {{ isApp ? t('fallbackApp') : t('fallbackWeb') }}
  </AppButton>
  <div
    v-else-if="eventsInvited.length || eventsWeek.length || coordinates"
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
          v-if="isInvitedMore"
          class="text-body-small text-link hover:text-link-hover"
          :to="localePath('guest')"
        >
          {{ t('seeAll') }}
        </AppLink>
      </div>
      <p v-if="countAwaitingReply" class="text-body-small text-fg-2">
        {{ t('invitationsAwaitingReply', countAwaitingReply) }}
      </p>
      <EventList :events="eventsInvited" is-invitation-linked />
      <div class="flex flex-col gap-3 rounded-medium bg-surface-raised p-4">
        <div class="flex gap-3">
          <AppIconBookmark
            aria-hidden="true"
            class="size-6 shrink-0 text-fg-2"
          />
          <div class="flex flex-col gap-1">
            <p class="text-headline">{{ t('invitationsKeepTitle') }}</p>
            <p class="text-body-small text-fg-2">
              {{ t('invitationsKeepDescription') }}
            </p>
          </div>
        </div>
        <AppButton
          :aria-label="t('invitationsKeepAction')"
          class="bg-surface text-fg-1"
          :to="localePath('account-create')"
          variant="ghost"
        >
          {{ t('invitationsKeepAction') }}
        </AppButton>
      </div>
    </section>
    <section
      v-if="eventsWeek.length || coordinates"
      :aria-labelledby="templateIdWeek"
      class="flex flex-col gap-2"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 :id="templateIdWeek" class="py-1 text-title3 text-balance">
          {{ coordinates ? t('nearbyTitle') : t('weekTitle') }}
        </h2>
        <AppFeature v-if="isGeolocationAvailable" feature="location-live">
          <AppButton
            :aria-label="t('nearbyAction')"
            :disabled="isLocating"
            size="none"
            variant="ghost"
            @click="locate"
          >
            {{ t('nearbyAction') }}
          </AppButton>
        </AppFeature>
        <AppLink
          v-if="isWeekMore"
          class="text-body-small text-link hover:text-link-hover"
          :to="localePath('discover')"
        >
          {{ t('seeAll') }}
        </AppLink>
      </div>
      <EventList v-if="eventsShown.length" :events="eventsShown" />
      <p v-else class="text-body-small text-fg-2">
        {{ t('nearbyEmpty') }}
      </p>
      <div
        class="flex items-center justify-between gap-3 rounded-medium bg-surface-raised p-4"
      >
        <div class="flex flex-col gap-1">
          <p class="text-headline">
            {{ coordinates ? t('nearbyCardTitle') : t('picksTitle') }}
          </p>
          <p class="text-body-small text-fg-2">
            {{
              coordinates
                ? isApp
                  ? t('nearbyCardDescriptionApp')
                  : t('nearbyCardDescriptionWeb')
                : t('picksDescription')
            }}
          </p>
        </div>
        <AppButton
          :aria-label="isApp ? t('picksActionApp') : t('picksActionWeb')"
          class="shrink-0 bg-surface px-4 py-2 text-body-small text-fg-1"
          size="none"
          :to="isApp ? localePath('account-create') : localePath('docs-app')"
          variant="ghost"
        >
          {{ isApp ? t('picksActionApp') : t('picksActionWeb') }}
        </AppButton>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useQuery } from '@urql/vue'

import { graphql } from '~~/gql/generated'

const COUNT_INVITED = 3
const COUNT_WEEK = 3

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
        timeZone
      }
      pageInfo {
        hasNextPage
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
        timeZone
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`)
const queryHomeEventListNearby = graphql(`
  query HomeEventListNearby(
    $first: Int!
    $latitude: Float!
    $longitude: Float!
    $radius: Float!
  ) {
    eventNearby(
      first: $first
      latitude: $latitude
      longitude: $longitude
      radius: $radius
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
        timeZone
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

// nearby, only once the visitor asked for it, as the position never leaves the device unasked
const NEARBY_RADIUS = 25_000 // meters
const coordinates = ref<{ latitude: number; longitude: number }>()
const isGeolocationAvailable = ref(false)
const isLocating = ref(false)
onMounted(() => {
  isGeolocationAvailable.value = 'geolocation' in navigator
})
const nearbyQuery = useQuery({
  pause: computed(() => !coordinates.value),
  query: queryHomeEventListNearby,
  variables: computed(() => ({
    first: COUNT_WEEK + COUNT_INVITED,
    latitude: coordinates.value?.latitude ?? 0,
    longitude: coordinates.value?.longitude ?? 0,
    radius: NEARBY_RADIUS,
  })),
})
const locate = () => {
  isLocating.value = true
  navigator.geolocation.getCurrentPosition(
    ({ coords: { latitude, longitude } }) => {
      coordinates.value = { latitude, longitude }
      isLocating.value = false
    },
    () => {
      toast.warning(t('nearbyError'))
      isLocating.value = false
    },
    { timeout: 10_000 },
  )
}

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
const isInvitedMore = computed(
  () => !!invitedQuery.data.value?.allEvents?.pageInfo.hasNextPage,
)
const rowIdsInvited = computed(
  () => new Set(eventsInvited.value.map(({ rowId }) => rowId)),
)
const eventsWeekUninvited = computed(() =>
  (weekQuery.data.value?.allEvents?.nodes ?? []).filter(
    ({ rowId }) => !rowIdsInvited.value.has(rowId),
  ),
)
const eventsWeek = computed(() =>
  eventsWeekUninvited.value.slice(0, COUNT_WEEK),
)
const isWeekMore = computed(
  () =>
    eventsWeekUninvited.value.length > COUNT_WEEK ||
    !!weekQuery.data.value?.allEvents?.pageInfo.hasNextPage,
)
const eventsNearby = computed(() =>
  (nearbyQuery.data.value?.eventNearby?.nodes ?? [])
    .filter(({ rowId }) => !rowIdsInvited.value.has(rowId))
    .slice(0, COUNT_WEEK),
)
const eventsShown = computed(() =>
  coordinates.value ? eventsNearby.value : eventsWeek.value,
)
</script>

<i18n lang="yaml">
de:
  fallbackApp: Konto erstellen
  fallbackWeb: App holen
  invitationsAwaitingReply: Eine Einladung wartet auf Deine Antwort | {count} Einladungen warten auf Deine Antwort
  invitationsKeepAction: Konto erstellen
  invitationsKeepDescription: Sie sind vorerst nur auf diesem Gerät gespeichert. Mit einem Konto siehst Du sie auf all Deinen Geräten.
  invitationsKeepTitle: Behalte Deine Einladungen
  invitationsTitle: Deine Einladungen
  nearbyAction: In meiner Nähe
  nearbyCardDescriptionApp: Speichere diese Gegend für Veranstaltungstipps.
  nearbyCardDescriptionWeb: Erfahre von neuen Veranstaltungen in Deiner Nähe.
  nearbyCardTitle: Mehr in Deiner Nähe
  nearbyEmpty: In Deiner Nähe ist gerade nichts geplant.
  nearbyError: Dein Standort konnte nicht ermittelt werden.
  nearbyTitle: In Deiner Nähe
  picksActionApp: Konto erstellen
  picksActionWeb: App holen
  picksDescription: Finde Veranstaltungen, die zu Dir passen.
  picksTitle: Nicht Dein Vibe?
  seeAll: Alle ansehen
  weekTitle: Demnächst
en:
  fallbackApp: Create account
  fallbackWeb: Get the app
  invitationsAwaitingReply: 1 invitation awaits your reply | {count} invitations await your reply
  invitationsKeepAction: Create account
  invitationsKeepDescription: They're only saved on this device for now. Create an account to see them on all your devices.
  invitationsKeepTitle: Keep your invitations
  invitationsTitle: Your invitations
  nearbyAction: Near me
  nearbyCardDescriptionApp: Save this area for event picks.
  nearbyCardDescriptionWeb: Hear about new events near you.
  nearbyCardTitle: More near you
  nearbyEmpty: Nothing is planned near you right now.
  nearbyError: Your location could not be determined.
  nearbyTitle: Near you
  picksActionApp: Create account
  picksActionWeb: Get the app
  picksDescription: Find events that fit you.
  picksTitle: Not your vibe?
  seeAll: See all
  weekTitle: Upcoming
</i18n>
