<template>
  <form novalidate @submit.prevent="form.handleSubmit">
    <div class="flex flex-col gap-4">
      <form.Field v-slot="{ field }" name="password">
        <Field>
          <FieldLabel for="input-password">{{
            t('passwordAccount')
          }}</FieldLabel>
          <FieldContent>
            <AppInputPassword
              id="input-password"
              :aria-invalid="isFieldInvalid(field)"
              autocomplete="current-password"
              :model-value="field.state.value"
              @blur="field.handleBlur"
              @keydown.enter.prevent
              @update:model-value="field.handleChange($event)"
            />
          </FieldContent>
          <FieldError
            v-if="isFieldInvalid(field)"
            :errors="field.state.meta.errors"
          />
        </Field>
      </form.Field>
      <div class="flex flex-col items-center">
        <AppButton
          :aria-label="t('deletion', { item: itemNameDeletion })"
          class="w-full"
          :loading="api.isFetching"
          type="submit"
          variant="primary-critical"
        >
          {{ t('deletion', { item: itemNameDeletion }) }}
        </AppButton>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import type { AnyVariables, UseMutationResponse } from '@urql/vue'
import { useForm } from '@tanstack/vue-form'
import { z } from 'zod'

const {
  errorsPgIds = undefined,
  isErrorToastHidden = undefined,
  isToastHidden = undefined,
  itemNameDeletion,
  itemNameSuccess,
  mutation,
  variables = undefined,
} = defineProps<{
  errorsPgIds?: Record<string, string>
  isErrorToastHidden?: boolean
  isToastHidden?: boolean
  itemNameDeletion: string
  itemNameSuccess: string
  mutation: UseMutationResponse<unknown, AnyVariables>
  variables?: Record<string, unknown>
}>()

const modelError = defineModel<Error>('error')

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()

// api data
const api = await useApiData([mutation])

// form
const formSchema = z.object({
  password: SCHEMA_PASSWORD,
})

const form = useForm({
  defaultValues: {
    password: '',
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    const result = await mutation.executeMutation({
      input: {
        password: value.password,
        ...variables,
      },
    })

    if (!getResultData(result)) return

    if (!isToastHidden) {
      toast.success(
        t('success', {
          item: itemNameSuccess,
        }),
      )
    }

    emit('success')
  },
  onSubmitInvalid: focusFieldInvalid,
})

// errors
const alertErrorDetails = useAlertErrorDetails()

watch(
  () => api.value.errors,
  (errors) => {
    if (errors.length && !isErrorToastHidden)
      alertErrorDetails({ errors, postgresErrorMap: errorsPgIds })
  },
)

useApiErrorModel({
  errorModel: modelError,
  errors: () => api.value.errors,
  postgresErrorMap: errorsPgIds,
})
</script>

<i18n lang="yaml">
de:
  deletion: '{item} endgültig löschen'
  passwordAccount: Konto-Passwort
  success: '{item} erfolgreich gelöscht.'
en:
  deletion: 'Delete {item} permanently'
  passwordAccount: Account password
  success: '{item} deleted successfully.'
</i18n>
