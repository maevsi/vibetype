<template>
  <form class="flex flex-col gap-5" @submit.prevent="form.handleSubmit">
    <form.Field v-slot="{ field }" name="reasons">
      <Field>
        <AppCheckboxGroup
          :items="reasons"
          :model-value="field.state.value"
          @update:model-value="
            (values) => {
              field.handleChange(values.map(String))
              field.handleBlur()
            }
          "
        >
          <template #legend>
            <span class="block text-center text-body">
              {{ t('drawerDescription') }}
            </span>
          </template>
        </AppCheckboxGroup>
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
  event: Pick<
    EventItemFragment,
    'accountByCreatedBy' | 'name' | 'rowId' | 'slug'
  >
}>()

const emit = defineEmits<{
  submitSuccess: []
}>()

const modelError = defineModel<Error>('error')
const { $csrfFetch } = useNuxtApp()

// template
const REASON_OTHER = 'other'
const reasons = [
  { label: t('drawerCheckboxSexual'), value: 'sexual' },
  { label: t('drawerCheckboxNudity'), value: 'nudity' },
  { label: t('drawerCheckboxViolence'), value: 'violence' },
  { label: t('drawerCheckboxDrugs'), value: 'drugs' },
  { label: t('drawerCheckboxOther'), value: REASON_OTHER },
]
const REASON_LENGTH_MAX = 2000
// the database stores one text reason per report, so the selected reasons are joined in the order shown
const reasonJoin = ({
  reasonOther,
  reasons: reasonsSelected,
}: {
  reasonOther: string
  reasons: string[]
}) =>
  reasons
    .filter(({ value }) => reasonsSelected.includes(value))
    .map(({ value }) =>
      value === REASON_OTHER ? `${value}: ${reasonOther.trim()}` : value,
    )
    .join(', ')

// form
const formSchema = z
  .object({
    reasonOther: z.string().trim(),
    reasons: z.array(z.string()).min(1),
  })
  .refine(
    ({ reasonOther, reasons }) =>
      !reasons.includes(REASON_OTHER) || reasonOther,
    {
      error: t('reasonOtherRequired'),
      path: ['reasonOther'],
    },
  )
  .refine((value) => reasonJoin(value).length <= REASON_LENGTH_MAX, {
    error: t('reasonOtherLengthMax', { max: REASON_LENGTH_MAX }),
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
    reasonOther: '',
    reasons: [] as string[],
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    const result = await createReportMutation.executeMutation({
      input: {
        report: {
          targetEventId: event.rowId,
          reason: reasonJoin(value),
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

    try {
      await $csrfFetch('/api/service/zammad/event-report', {
        body: {
          eventId: event.rowId,
          eventName: event.name,
          eventSlug: event.slug,
          organizerUsername: event.accountByCreatedBy?.username,
          reason: reasonJoin(value),
        },
        method: 'POST',
      })
    } catch (error) {
      // the report is saved already and cannot be submitted twice, so the reporter is not bothered with this
      console.error(error)
    }

    form.reset(value)

    emit('submitSuccess')
  },
  onSubmitInvalid: focusFieldInvalid,
})

const isReasonOther = form.useStore((state) =>
  state.values.reasons.includes(REASON_OTHER),
)

useFormLeaveConfirmation(form)
</script>

<i18n lang="yaml">
de:
  drawerDescription: Warum möchtest Du diese Veranstaltung melden?
  drawerCheckboxDrugs: Drogenmissbrauch
  drawerCheckboxNudity: Nacktheit
  drawerCheckboxOther: Anderes
  drawerCheckboxSexual: Sexueller Inhalt
  drawerCheckboxViolence: Gewalt
  errorCreate: Es gab ein Problem beim Speichern Deiner Meldung
  reasonOther: Grund
  reasonOtherLengthMax: Deine Meldung darf höchstens {max} Zeichen lang sein.
  reasonOtherPlaceholder: Die Veranstaltung ist ein Betrugsversuch.
  reasonOtherRequired: Bitte nenne den Grund für Deine Meldung.
en:
  drawerDescription: Why are you reporting this event?
  drawerCheckboxDrugs: Drugs
  drawerCheckboxNudity: Nudity
  drawerCheckboxOther: Other
  drawerCheckboxSexual: Sexual actions
  drawerCheckboxViolence: Violence
  errorCreate: There was an issue saving your report
  reasonOther: Reason
  reasonOtherLengthMax: Your report can be at most {max} characters long.
  reasonOtherPlaceholder: The event is a scam.
  reasonOtherRequired: Please name the reason for your report.
</i18n>
