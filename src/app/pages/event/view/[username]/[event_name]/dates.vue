<template>
  <LayoutPage>
    <LayoutTopBar>{{ t('title') }}</LayoutTopBar>
    <div v-if="groupedEvent" class="flex flex-col gap-6">
      <div class="flex flex-col gap-1">
        <h1 class="text-title2">{{ groupedEvent.name }}</h1>
        <p
          v-if="groupedEvent.occurrences?.length"
          class="text-body-small text-fg-2"
        >
          {{ t('occurrenceCount', { count: groupedEvent.occurrences.length }) }}
        </p>
      </div>
      <div class="grid gap-6 md:grid-cols-2">
        <template v-for="section in sections" :key="section.key">
          <section
            v-if="section.occurrences.length"
            class="flex flex-col gap-2"
          >
            <h2 class="text-headline">{{ section.label }}</h2>
            <ul class="flex flex-col">
              <li
                v-for="occurrence in section.occurrences"
                :key="occurrence.start"
              >
                <EventDashlet>
                  <AppLink
                    v-if="occurrence.slug"
                    :to="
                      localePath({
                        name: 'event-view-username-event_name',
                        params: {
                          event_name: occurrence.slug,
                          username:
                            occurrence.username ?? route.params.username,
                        },
                      })
                    "
                  >
                    <EventTime
                      :datetime="occurrence.start"
                      :time-zone="event?.timeZone ?? 'Europe/Berlin'"
                    />
                  </AppLink>
                  <EventTime
                    v-else
                    :datetime="occurrence.start"
                    :time-zone="event?.timeZone ?? 'Europe/Berlin'"
                  />
                  <template #icon><AppIconCalendar /></template>
                </EventDashlet>
              </li>
            </ul>
          </section>
        </template>
      </div>
    </div>
    <div v-else />
  </LayoutPage>
</template>

<script setup lang="ts">
import { gql } from '@urql/core'

import type { ReccoomEvent } from '~~/shared/utils/reccoom'

const { t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const requestFetch = useRequestFetch()

const eventQuery = gql`
  query EventDates($slug: String!, $username: String!) {
    accountByUsername(username: $username) {
      eventsByCreatedBy(condition: { slug: $slug }) {
        nodes {
          id
          rowId
          timeZone
        }
      }
    }
  }
`
const eventApiQuery = useApiQuery({
  query: eventQuery,
  variables: computed(() => ({
    slug: String(route.params.event_name),
    username: String(route.params.username),
  })),
})
await useApiData([eventApiQuery])
const event = computed(
  () =>
    eventApiQuery.data.value?.accountByUsername?.eventsByCreatedBy?.nodes[0],
)

const { data: groupedEvent } = await useAsyncData(
  () => `event-dates-reccoom:${route.path}`,
  async () => {
    const eventId = event.value?.rowId
    if (!eventId) return null
    try {
      return await requestFetch<ReccoomEvent>(
        `/api/service/reccoom/events/${eventId}`,
      )
    } catch {
      return null
    }
  },
)

type Occurrence = { slug?: string; start: string; username?: string | null }
const occurrences = computed<Occurrence[]>(() => {
  const list = groupedEvent.value?.occurrences
  if (list?.length) return list
  return (groupedEvent.value?.dates ?? []).map((start) => ({ start }))
})
const now = Date.now()
const sections = computed(() => [
  {
    key: 'upcoming',
    label: t('upcoming'),
    occurrences: occurrences.value.filter(
      (occurrence) => Date.parse(occurrence.start) >= now,
    ),
  },
  {
    key: 'past',
    label: t('past'),
    occurrences: occurrences.value
      .filter((occurrence) => Date.parse(occurrence.start) < now)
      .reverse(),
  },
])

useHeadDefault({ title: groupedEvent.value?.name ?? t('title') })
</script>

<i18n lang="yaml">
de:
  occurrenceCount: '{count} Termine'
  past: Vergangen
  title: Weitere Termine
  upcoming: Kommend
en:
  occurrenceCount: '{count} dates'
  past: Past
  title: More dates
  upcoming: Coming up
</i18n>
