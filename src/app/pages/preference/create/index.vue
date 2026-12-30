<template>
  <section :aria-labelledby="templateIdTitle" class="flex flex-1 flex-col">
    <LayoutTopBar>
      <span :id="templateIdTitle">
        {{ title }}
      </span>
      <template v-if="previous" #back>
        <AppButton
          :aria-label="t('back')"
          size="icon"
          variant="secondary"
          @click="step = previous"
        >
          <AppIconBack />
        </AppButton>
      </template>
    </LayoutTopBar>
    <AppStepPanel v-slot="attributes" :is-active="step === 'default'">
      <PreferenceStepWelcome v-bind="attributes" @next="step = stepFirst" />
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'size'">
      <PreferenceStepSize
        v-bind="attributes"
        v-model:error="error"
        :step-count
        @next="step = 'format'"
      />
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'format'">
      <PreferenceStepFormat
        v-bind="attributes"
        v-model:error="error"
        :step-count
        :step-index="stepIndexOffset + 1"
        @next="step = 'category'"
      />
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'category'">
      <PreferenceStepCategory
        v-bind="attributes"
        v-model:error="error"
        :step-count
        :step-index="stepIndexOffset + 2"
        @next="step = 'location'"
      />
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'location'">
      <PreferenceStepLocation
        v-bind="attributes"
        v-model:error="error"
        :step-count
        :step-index="stepIndexOffset + 3"
        @next="step = 'done'"
      />
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'done'">
      <PreferenceStepDone v-bind="attributes" @next="showRecommendations" />
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'error'">
      <LayoutPage v-bind="attributes">
        <LayoutPageResult :message="error?.message" type="error">
          <template #description>
            {{ t('globalTryAgain') }}
          </template>
        </LayoutPageResult>
        <template #bottom>
          <AppButton
            :aria-label="t('errorBack')"
            class="w-full max-w-sm"
            variant="primary"
            @click="error = undefined"
          >
            {{ t('errorBack') }}
          </AppButton>
        </template>
      </LayoutPage>
    </AppStepPanel>
  </section>
</template>

<script setup lang="ts">
defineRouteRules({
  robots: false,
})

const { t } = useI18n()
const localePath = useLocalePath()
const templateIdTitle = useId()

// validation
await useSignInRequired()

// The size step is hidden until enough users attend events for it to matter, set to `true` to restore it.
const isSizeStepEnabled = false
const stepFirst = isSizeStepEnabled ? 'size' : 'format'
const stepIndexOffset = isSizeStepEnabled ? 1 : 0
const stepCount = stepIndexOffset + 3

// stepper
const { error, step, previous, title } = useStepperPage<
  'size' | 'format' | 'category' | 'location' | 'done'
>({
  steps: {
    default: {
      title: t('title'),
    },
    size: {
      previous: 'default',
    },
    format: {
      previous: isSizeStepEnabled ? 'size' : 'default',
    },
    category: {
      previous: 'format',
    },
    location: {
      previous: 'category',
    },
    done: {
      previous: 'location',
    },
  },
})

// the done step promises the recommendations, so it leads there wherever the
// setup started, like the settings, and leaves the finished setup out of history
const showRecommendations = () =>
  navigateTo(localePath('dashboard'), { replace: true })

// page
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  back: Zurück
  errorBack: Zurück zum KI-Setup
  title: KI einrichten
en:
  back: Back
  errorBack: Back to AI setup
  title: Set up AI
</i18n>
