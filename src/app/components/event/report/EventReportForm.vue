<template>
  <form class="flex flex-col gap-5" @submit.prevent="form.handleSubmit">
    <form.Field v-slot="{ field }" name="reason">
      <Field>
        <AppRadioGroup
          :items="reasons"
          :model-value="field.state.value"
          @update:model-value="
            (value) => {
              field.handleChange(String(value ?? ''))
              field.handleBlur()
            }
          "
        >
          <template #legend>
            <span class="block text-center text-body">
              {{ t('drawerDescription') }}
            </span>
          </template>
        </AppRadioGroup>
        <FieldError
          v-if="isFieldInvalid(field)"
          :errors="field.state.meta.errors"
        />
      </Field>
    </form.Field>
    <form.Field v-if="isReasonOther" v-slot="{ field }" name="reasonOther">
      <Field>
        <FieldLabel :for="field.name">
          {{ t('reasonOther') }}
        </FieldLabel>
        <Textarea
          :id="field.name"
          :aria-invalid="isFieldInvalid(field)"
          :model-value="field.state.value"
          :name="field.name"
          :placeholder="t('reasonOtherPlaceholder')"
          required
          rows="4"
          @blur="field.handleBlur"
          @input="
            field.handleChange(($event.target as HTMLTextAreaElement).value)
          "
        />
        <FieldError
          v-if="isFieldInvalid(field)"
          :errors="field.state.meta.errors"
        />
      </Field>
    </form.Field>
  </form>
</template>

<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useMutation } from '@urql/vue'
import { z } from 'zod'

import { graphql } from '~~/gql/generated'
import type { EventItemFragment } from '~~/gql/generated/graphql'

const { t } = useI18n()

const { accountId, event } = defineProps<{
  accountId: string
  event: Pick<EventItemFragment, 'rowId'>
}>()

const emit = defineEmits<{
  submitSuccess: []
}>()

const modelError = defineModel<Error>('error')

// template
const REASON_OTHER = 'other'
const reasons = [
  { label: t('drawerRadioSexual'), value: 'sexual' },
  { label: t('drawerRadioNudity'), value: 'nudity' },
  { label: t('drawerRadioViolence'), value: 'violence' },
  { label: t('drawerRadioDrugs'), value: 'drugs' },
  { label: t('drawerRadioOther'), value: REASON_OTHER },
]
// form
const formSchema = z
  .object({
    reason: z.string().min(1),
    reasonOther: z.string().trim().max(2000),
  })
  .refine(({ reason, reasonOther }) => reason !== REASON_OTHER || reasonOther, {
    error: t('reasonOtherRequired'),
    path: ['reasonOther'],
  })

// api data
const createReportMutation = useMutation(
  graphql(`
    mutation CreateReport($input: CreateReportInput!) {
      createReport(input: $input) {
        clientMutationId
      }
    }
  `),
)

defineExpose({
  isSubmitting: computed(() => createReportMutation.fetching.value),
})

const form = useForm({
  defaultValues: {
    reason: '',
    reasonOther: '',
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    const result = await createReportMutation.executeMutation({
      input: {
        report: {
          targetEventId: event.rowId,
          reason:
            value.reason === REASON_OTHER
              ? value.reasonOther.trim()
              : value.reason,
          createdBy: accountId,
        },
      },
    })

    if (!getResultData(result)) {
      modelError.value = new Error(
        result.error ? t('errorCreate') : t('globalErrorNoData'),
      )
      return
    }

    form.reset(value)

    emit('submitSuccess')
  },
  onSubmitInvalid: focusFieldInvalid,
})

const isReasonOther = form.useStore(
  (state) => state.values.reason === REASON_OTHER,
)

useFormLeaveConfirmation(form)
</script>

<i18n lang="yaml">
de:
  drawerDescription: Warum möchtest Du diese Veranstaltung melden?
  drawerRadioDrugs: Drogenmissbrauch
  drawerRadioNudity: Nacktheit
  drawerRadioOther: Anderes
  drawerRadioSexual: Sexueller Inhalt
  drawerRadioViolence: Gewalt
  errorCreate: Es gab ein Problem beim Speichern Deiner Meldung
  reasonOther: Grund
  reasonOtherPlaceholder: Die Veranstaltung ist ein Betrugsversuch.
  reasonOtherRequired: Bitte nenne den Grund für Deine Meldung.
en:
  drawerDescription: Why are you reporting this event?
  drawerRadioDrugs: Drugs
  drawerRadioNudity: Nudity
  drawerRadioOther: Other
  drawerRadioSexual: Sexual actions
  drawerRadioViolence: Violence
  errorCreate: There was an issue saving your report
  reasonOther: Reason
  reasonOtherPlaceholder: The event is a scam.
  reasonOtherRequired: Please name the reason for your report.
</i18n>
