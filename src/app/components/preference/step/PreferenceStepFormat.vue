<template>
  <LayoutPage>
    <div class="flex flex-col gap-4">
      <AppStepProgress
        class="justify-start"
        :count="stepCount"
        :index="stepIndex"
      />
      <span class="text-heading-large text-balance">
        {{ t('title') }}
      </span>
      <span class="text-body text-fg-2">
        {{ t('description') }}
      </span>
      <div>
        <ul class="grid grid-cols-3 gap-3">
          <li v-for="eventFormat in eventFormats" :key="eventFormat.rowId">
            <PreferenceElement
              v-if="eventFormat.label && eventFormat.label !== eventFormat.name"
              :id="eventFormat.rowId"
              :name="eventFormat.label"
              :selected="preferenceEventFormatIds"
              @toggle="togglePreferenceSelection(eventFormat.rowId)"
            >
              <AppIconPreferenceFormatConference
                v-if="eventFormat.name === 'conference'"
              />
              <AppIconPreferenceFormatDemonstration
                v-else-if="eventFormat.name === 'demo'"
              />
              <AppIconPreferenceFormatExhibition
                v-else-if="eventFormat.name === 'exhibition'"
              />
              <AppIconPreferenceFormatFestival
                v-else-if="eventFormat.name === 'festival'"
              />
              <AppIconPreferenceFormatHackathon
                v-else-if="eventFormat.name === 'hackathon'"
              />
              <AppIconPreferenceFormatLecture
                v-else-if="eventFormat.name === 'lecture'"
              />
              <AppIconPreferenceFormatLivePerformance
                v-else-if="eventFormat.name === 'live-performance'"
              />
              <AppIconPreferenceFormatMeetup
                v-else-if="eventFormat.name === 'meetup'"
              />
              <AppIconPreferenceFormatParty
                v-else-if="eventFormat.name === 'party'"
              />
              <AppIconPreferenceFormatSeminar
                v-else-if="eventFormat.name === 'seminar'"
              />
              <AppIconPreferenceFormatWorkshop
                v-else-if="eventFormat.name === 'workshop'"
              />
              <AppIconPreferenceOther
                v-else-if="eventFormat.name === 'other'"
              />
            </PreferenceElement>
          </li>
        </ul>
      </div>
    </div>
    <template #bottom>
      <AppButton
        :aria-label="t('button')"
        class="w-full max-w-md"
        @click="emit('next')"
      >
        {{ t('button') }}
      </AppButton>
    </template>
  </LayoutPage>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'
import {
  getPreferenceEventFormatItem,
  useAllPreferenceEventFormatsQuery,
} from '~~/shared/utils/preference/eventFormat'

const { stepCount, stepIndex } = defineProps<{
  stepCount: number
  stepIndex: number
}>()

const emit = defineEmits<{
  next: []
}>()

// template
const { t } = useI18n()
const translate = (nameKey: string) => {
  switch (nameKey) {
    case 'conference':
      return t('formatConference')
    case 'demo':
      return t('formatDemonstration')
    case 'exhibition':
      return t('formatExhibition')
    case 'festival':
      return t('formatFestival')
    case 'hackathon':
      return t('formatHackathon')
    case 'lecture':
      return t('formatLecture')
    case 'live-performance':
      return t('formatLivePerformance')
    case 'meetup':
      return t('formatMeetup')
    case 'other':
      return t('formatOther')
    case 'party':
      return t('formatParty')
    case 'seminar':
      return t('formatSeminar')
    case 'workshop':
      return t('formatWorkshop')
    default:
      return undefined
  }
}

// api data
const allFormatsQuery = useApiQuery({
  query: graphql(`
    query AllEventFormats {
      allEventFormats {
        nodes {
          id
          name
          rowId
        }
      }
    }
  `),
})
const allPreferenceEventFormatsQuery = useAllPreferenceEventFormatsQuery()
const createPreferenceEventFormatMutation = useMutation(
  graphql(`
    mutation CreatePreferenceEventFormat(
      $input: CreatePreferenceEventFormatInput!
    ) {
      createPreferenceEventFormat(input: $input) {
        preferenceEventFormat {
          ...PreferenceEventFormatItem
        }
      }
    }
  `),
)
const deletePreferenceEventFormatByAccountIdAndFormatIdMutation = useMutation(
  graphql(`
    mutation DeletePreferenceEventFormatByAccountIdAndFormatId(
      $input: DeletePreferenceEventFormatByAccountIdAndFormatIdInput!
    ) {
      deletePreferenceEventFormatByAccountIdAndFormatId(input: $input) {
        deletedPreferenceEventFormatId
      }
    }
  `),
)
const api = await useApiData([
  allFormatsQuery,
  allPreferenceEventFormatsQuery,
  createPreferenceEventFormatMutation,
  deletePreferenceEventFormatByAccountIdAndFormatIdMutation,
])

const eventFormats = computed(() =>
  api.value.data.allEventFormats?.nodes
    .filter(isNeitherNullNorUndefined)
    .map((item) => ({ ...item, label: translate(item.name) }))
    .sort((a, b) => {
      if (a.name === 'other') return 1
      if (b.name === 'other') return -1
      return a.name.localeCompare(b.name)
    }),
)
const preferenceEventFormatIds = computed(
  () =>
    api.value.data.allPreferenceEventFormats?.nodes
      .map(getPreferenceEventFormatItem)
      .filter(isNeitherNullNorUndefined)
      .map((item) => item.formatId) || [],
)

const store = useStore()
const togglePreferenceSelection = async (formatId: string) => {
  if (!store.signedInAccountId) return

  if (preferenceEventFormatIds.value.includes(formatId)) {
    await deletePreferenceEventFormatByAccountIdAndFormatIdMutation.executeMutation(
      {
        input: {
          accountId: store.signedInAccountId,
          formatId,
        },
      },
    )
  } else {
    await createPreferenceEventFormatMutation.executeMutation({
      input: {
        preferenceEventFormat: {
          accountId: store.signedInAccountId,
          formatId,
        },
      },
    })
  }
}

const modelError = defineModel<Error>('error')
useApiErrorModel({
  errorModel: modelError,
  errors: () => api.value.errors,
})
</script>

<i18n lang="yaml">
de:
  button: Weiter
  description: 'Ob gemütliches Beisammensein oder lebhaftes Festival: Wir möchten Deine Favoriten kennen! Teile einfach ein paar Deiner Lieblingsformate.'
  formatConference: Konferenz
  formatDemonstration: Demonstration
  formatExhibition: Ausstellung
  formatFestival: Festival
  formatHackathon: Hackathon
  formatLecture: Vortrag
  formatLivePerformance: Live-Auftritt
  formatMeetup: Meetup
  formatOther: Andere
  formatParty: Party
  formatSeminar: Seminar
  formatWorkshop: Workshop
  title: Wähle Deine bevorzugten Veranstaltungsformate!
en:
  button: Next
  description: Whether it's a cozy gathering or a lively festival, we'd love to hear your favorites! Just share some of your top picks.
  formatConference: Conference
  formatDemonstration: Demonstration
  formatExhibition: Exhibition
  formatFestival: Festival
  formatHackathon: Hackathon
  formatLecture: Lecture
  formatLivePerformance: Live Performance
  formatMeetup: Meetup
  formatOther: Other
  formatParty: Party
  formatSeminar: Seminar
  formatWorkshop: Workshop
  title: Pick your favorite event formats!
</i18n>
