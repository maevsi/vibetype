<template>
  <LayoutPage>
    <div class="flex flex-col items-start gap-3">
      <div
        aria-hidden="true"
        class="flex size-16 items-center justify-center rounded-full bg-surface-raised text-action-primary"
      >
        <AppIconNetworkIntelligence class="size-8" />
      </div>
      <span class="text-heading-large text-balance">
        {{ t('title') }}
      </span>
      <span class="text-body text-fg-2">
        {{ t('description1') }}
      </span>
      <span class="text-caption text-fg-3">
        {{ t('description2') }}
      </span>
    </div>
    <template #bottom>
      <AppButton
        :aria-label="t('button')"
        class="w-full max-w-md"
        @click="emit('next')"
      >
        {{ t('button') }}
      </AppButton>
      <AppButton
        v-if="hasPreferences"
        :aria-label="t('reset')"
        class="w-full max-w-md"
        variant="tertiary-critical"
        @click="isResetOpen = true"
      >
        {{ t('reset') }}
      </AppButton>
    </template>
    <PreferenceResetDrawer
      v-model:open="isResetOpen"
      @success="toast.success(t('resetSuccess'))"
    />
  </LayoutPage>
</template>

<script setup lang="ts">
import { graphql } from '~~/gql/generated'

const emit = defineEmits<{
  next: []
}>()

const { t } = useI18n()

// api data
const preferenceCountQuery = useApiQuery({
  query: graphql(`
    query PreferenceStepWelcomeCount {
      allPreferenceEventCategories {
        totalCount
      }
      allPreferenceEventFormats {
        totalCount
      }
      allPreferenceEventLocations {
        totalCount
      }
      allPreferenceEventSizes {
        totalCount
      }
    }
  `),
})
await useApiData([preferenceCountQuery])

// computations
const hasPreferences = computed(() =>
  Object.values(preferenceCountQuery.data.value ?? {}).some(
    (connection) => (connection?.totalCount ?? 0) > 0,
  ),
)

// data
const isResetOpen = ref(false)
</script>

<i18n lang="yaml">
de:
  button: Start
  description1: Lass uns gemeinsam @.upper:{'globalSiteName'} helfen, die perfekten Veranstaltungen für Dich zu finden! Teile ein paar Infos über Dich und Deine Vorlieben, und wir schlagen Dir Veranstaltungen vor, die genau Deinen Geschmack treffen.
  description2: Du kannst Deine Präferenzen jederzeit anpassen.
  reset: Präferenzen zurücksetzen
  resetSuccess: Präferenzen zurückgesetzt
  title: Lass uns Deinen Vibe einrichten
en:
  button: Start
  description1: Let's help @.upper:{'globalSiteName'} uncover the perfect events for you! Share a few details about yourself and your preferences, and we'll suggest events that suit your tastes.
  description2: You can fine-tune your preferences anytime.
  reset: Reset preferences
  resetSuccess: Preferences reset
  title: Let's set up your vibe
</i18n>
