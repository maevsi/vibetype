<template>
  <form @submit.prevent="form.handleSubmit">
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
const reasons = [
  { label: t('drawerRadioSexual'), value: 'sexual' },
  { label: t('drawerRadioNudity'), value: 'nudity' },
  { label: t('drawerRadioViolence'), value: 'violence' },
  { label: t('drawerRadioDrugs'), value: 'drugs' },
  { label: t('drawerRadioOther'), value: 'other' },
]
// form
const formSchema = z.object({
  reason: z.string().min(1).max(2000),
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
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    const result = await createReportMutation.executeMutation({
      input: {
        report: {
          targetEventId: event.rowId,
          reason: value.reason,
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
en:
  drawerDescription: Why are you reporting this event?
  drawerRadioDrugs: Drugs
  drawerRadioNudity: Nudity
  drawerRadioOther: Other
  drawerRadioSexual: Sexual actions
  drawerRadioViolence: Violence
  errorCreate: There was an issue saving your report
</i18n>
