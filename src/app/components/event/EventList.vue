<template>
  <div v-if="events?.length" class="flex flex-col items-center gap-4">
    <AppMap v-if="isMapVisible" :events>
      <!-- without it, the pressed map button would show an empty map with no hint why -->
      <div
        v-if="!isLocationAny"
        class="absolute inset-0 flex items-center justify-center p-4"
      >
        <p
          class="max-w-xs rounded-large bg-surface/90 px-4 py-3 text-center text-body-small text-fg-1 shadow-sm"
        >
          {{ t('mapEmpty') }}
        </p>
      </div>
    </AppMap>
    <div v-if="isGroupedByDay" class="flex w-full flex-col gap-10">
      <section
        v-for="eventGroup in eventGroups"
        :key="eventGroup.key"
        class="flex flex-col gap-4"
      >
        <AppSectionTitle>
          {{ eventGroup.heading }}
        </AppSectionTitle>
        <ul class="flex flex-col gap-3">
          <li v-for="event in eventGroup.events" :key="event.rowId">
            <EventCard
              :badge
              :distance-kilometers="getDistanceKilometersEvent(event)"
              :event
              :is-invitation-linked
            />
          </li>
        </ul>
      </section>
    </div>
    <ul v-else class="flex w-full flex-col gap-3">
      <li v-for="event in events" :key="event.rowId">
        <EventCard
          :badge
          :distance-kilometers="getDistanceKilometersEvent(event)"
          :event
          :is-invitation-linked
        />
      </li>
    </ul>
    <AppButton
      v-if="hasNextPage"
      :aria-label="t('globalShowMore')"
      :loading="isLoading"
      @click="emit('loadMore')"
    >
      {{ t('globalShowMore') }}
    </AppButton>
  </div>
  <AppLoaderPlaceholder
    v-else-if="isLoading"
    class="flex-col items-stretch justify-start gap-3"
  >
    <EventCardSkeleton v-for="index in 3" :key="index" />
  </AppLoaderPlaceholder>
  <slot v-else name="empty">
    <AppEmptyState :title="t('noEvents')">
      <template #icon><AppIconCalendar /></template>
    </AppEmptyState>
  </slot>
</template>

<script setup lang="ts">
import type { DeepReadonly } from 'vue'

import type { AppMapEvent } from '~/components/app/AppMap.vue'
import { getDistanceKilometersNearest } from '~~/shared/utils/distance'
import {
  getPreferenceEventLocationItem,
  useAllPreferenceEventLocationsQuery,
} from '~~/shared/utils/preference/eventLocation'
import type { EventCardBadge, EventCardProps } from './card/EventCard.vue'

// compiler
type EventListEvent = DeepReadonly<EventCardProps['event'] & AppMapEvent>
const {
  badge = undefined,
  isGroupedByDay = false,
  isInvitationLinked = false,
  isLoading = false,
  isMapVisible = false,
  events = undefined,
  hasNextPage,
} = defineProps<{
  badge?: EventCardBadge
  isGroupedByDay?: boolean
  isInvitationLinked?: boolean
  isLoading?: boolean
  isMapVisible?: boolean
  events?: readonly EventListEvent[]
  hasNextPage?: boolean
}>()

const emit = defineEmits<{
  loadMore: []
}>()

// map
const isLocationAny = computed(() =>
  events?.some((event) => event.addressByAddressId?.location),
)

// distance
const store = useStore()
// preferences are readable by accounts only
const preferenceEventLocationsQuery = store.signedInAccountId
  ? useAllPreferenceEventLocationsQuery()
  : undefined
const preferenceEventLocations = computed(
  () =>
    preferenceEventLocationsQuery?.data.value?.allPreferenceEventLocations?.nodes.flatMap(
      (node) => {
        const location = getPreferenceEventLocationItem(node)?.location
        return location ? [location] : []
      },
    ) ?? [],
)
const getDistanceKilometersEvent = (event: EventListEvent) => {
  const location = event.addressByAddressId?.location
  return event.isInPerson && location
    ? getDistanceKilometersNearest(preferenceEventLocations.value, location)
    : undefined
}

// grouping
const { locale, t } = useI18n()
const now = useNow()
const timeZone = useTimeZoneHydrated()
const eventGroups = computed(() => {
  if (!isGroupedByDay || !events) return []

  const yearCurrent = Intl.DateTimeFormat('en-US', {
    timeZone: timeZone.value,
    year: 'numeric',
  }).format(now.value)

  return groupByDay({
    getDate: (event) => event.start,
    getTimeZone: (event) => event.timeZone,
    items: events,
    now: now.value,
    timeZone: timeZone.value,
  }).map(({ day, items, relativeDay }) => ({
    events: items,
    heading:
      relativeDay === 'today'
        ? t('today')
        : relativeDay === 'tomorrow'
          ? t('tomorrow')
          : // the day is midnight UTC of the calendar day, see `groupByDay`
            relativeDay === 'week'
            ? Intl.DateTimeFormat(locale.value, {
                timeZone: 'UTC',
                weekday: 'long',
              }).format(day)
            : Intl.DateTimeFormat(locale.value, {
                day: 'numeric',
                month: 'long',
                timeZone: 'UTC',
                year:
                  String(day.getUTCFullYear()) === yearCurrent
                    ? undefined
                    : 'numeric',
              }).format(day),
    key: items[0]?.rowId,
  }))
})
</script>

<i18n lang="yaml">
de:
  mapEmpty: Keine dieser Veranstaltungen hat eine Adresse auf der Karte. Online-Veranstaltungen erscheinen hier nicht.
  noEvents: Keine Veranstaltungen gefunden
  today: Heute
  tomorrow: Morgen
en:
  mapEmpty: None of these events has an address on the map. Online events don't appear here.
  noEvents: No events found
  today: Today
  tomorrow: Tomorrow
</i18n>
