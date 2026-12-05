<template>
  <section :aria-labelledby="templateIdTitle" class="flex flex-1 flex-col">
    <LayoutTopBar>
      <span :id="templateIdTitle">
        {{ title }}
      </span>
    </LayoutTopBar>
    <AppStepPanel v-slot="attributes" :is-active="step === 'default'">
      <LayoutPage v-bind="attributes">
        <div class="flex flex-col items-start gap-3">
          <span class="text-heading-large text-balance">
            {{ t('heading') }}
          </span>
          <span class="text-body text-fg-2">
            {{ t('description') }}
          </span>
        </div>
        <FormEarlyBird
          :id="templateIdForm"
          v-model:error="error"
          v-model:is-submitting="isSubmitting"
          is-leaving
          @success="step = 'submission'"
        />
        <template #bottom>
          <AppButton
            :aria-label="t('button')"
            class="w-full max-w-md"
            :form="templateIdForm"
            :loading="isSubmitting"
            type="submit"
            variant="primary-critical"
          >
            {{ t('button') }}
          </AppButton>
        </template>
      </LayoutPage>
    </AppStepPanel>
    <AppStepPanel v-slot="attributes" :is-active="step === 'submission'">
      <LayoutPage v-bind="attributes">
        <LayoutPageResult is-start-aligned type="success">
          <template #title>
            {{ t('submissionTitle') }}
          </template>
          <template #description>
            {{ t('submissionDescription') }}
          </template>
        </LayoutPageResult>
        <template #bottom>
          <AppButton
            :aria-label="t('ok')"
            class="w-full max-w-md"
            @click="store.navigateBack()"
          >
            {{ t('ok') }}
          </AppButton>
        </template>
      </LayoutPage>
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
            :aria-label="t('backToForm')"
            class="w-full max-w-md"
            variant="primary"
            @click="restart"
          >
            {{ t('backToForm') }}
          </AppButton>
        </template>
      </LayoutPage>
    </AppStepPanel>
  </section>
</template>

<script setup lang="ts">
const { t } = useI18n()
const store = useStore()
const templateIdForm = useId()
const templateIdTitle = useId()

// validation
await useSignInRequired()

// data
const isSubmitting = ref(false)

// stepper
const { error, restart, step, title } = useStepperPage<'submission'>({
  steps: {
    default: {
      title: t('title'),
    },
    submission: {},
  },
})

// page
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  backToForm: Zurück zum Formular
  button: Programm verlassen
  description: Schade, dass Du gehst! Bestätige Deinen Namen und Deine E-Mail-Adresse, damit wir Dir keine Neuigkeiten zum Programm mehr schicken und Deine Teilnahme entfernen.
  heading: Early-Bird-Programm verlassen
  ok: OK
  submissionDescription: Wir schicken Dir keine Neuigkeiten zum Programm mehr und entfernen Deine Teilnahme. Du kannst jederzeit wieder mitmachen.
  submissionTitle: Du hast das Programm verlassen
  title: Early-Bird-Programm
en:
  backToForm: Back to Form
  button: Leave the program
  description: Sorry to see you go! Confirm your name and email address so that we stop sending you program updates and remove your participation.
  heading: Leave the Early Bird program
  ok: OK
  submissionDescription: We'll stop sending you program updates and remove your participation. You can join again at any time.
  submissionTitle: You left the program
  title: Early Bird Program
</i18n>
