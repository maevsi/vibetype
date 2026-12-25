<template>
  <form class="flex flex-col gap-5" @submit.prevent="form.handleSubmit">
    <form.Field v-slot="{ field }" name="userName">
      <Field>
        <FieldLabel :for="field.name">
          {{ t('userName') }}
        </FieldLabel>
        <FieldContent>
          <Input
            :id="field.name"
            :aria-invalid="isFieldInvalid(field)"
            :model-value="field.state.value"
            :name="field.name"
            required
            type="text"
            @blur="field.handleBlur"
            @input="
              field.handleChange(($event.target as HTMLInputElement).value)
            "
          />
        </FieldContent>
        <FieldError
          v-if="isFieldInvalid(field)"
          :errors="field.state.meta.errors"
        />
      </Field>
    </form.Field>
    <form.Field v-slot="{ field }" name="userEmailAddress">
      <Field>
        <FieldLabel :for="field.name">
          {{ t('userEmailAddress') }}
        </FieldLabel>
        <FieldContent>
          <Input
            :id="field.name"
            :aria-invalid="isFieldInvalid(field)"
            :model-value="field.state.value"
            :name="field.name"
            required
            type="email"
            @blur="field.handleBlur"
            @input="
              field.handleChange(($event.target as HTMLInputElement).value)
            "
          />
        </FieldContent>
        <FieldError
          v-if="isFieldInvalid(field)"
          :errors="field.state.meta.errors"
        />
      </Field>
    </form.Field>
    <FormPrivacyNotice />
    <FormFieldCaptcha v-model:captcha-is-used="captchaIsUsed" :form />
  </form>
</template>

<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useMutation } from '@urql/vue'
import { z } from 'zod'

import { graphql } from '~~/gql/generated'

// compiler
const { isLeaving } = defineProps<{
  isLeaving?: boolean
}>()

const emit = defineEmits<{
  success: []
}>()

// prefill
const prefill = await useUserPrefill()

// api data
const createAchievementMutation = useMutation(
  graphql(`
    mutation EarlyBirdJoin($input: CreateAchievementInput!) {
      createAchievement(input: $input) {
        clientMutationId
      }
    }
  `),
)
const deleteAchievementMutation = useMutation(
  graphql(`
    mutation EarlyBirdLeave(
      $input: DeleteAchievementByAccountIdAndAchievementInput!
    ) {
      deleteAchievementByAccountIdAndAchievement(input: $input) {
        clientMutationId
      }
    }
  `),
)
const store = useStore()

// form
const modelError = defineModel<Error>('error')
const isSubmitting = defineModel<boolean>('isSubmitting', { default: false })
const captchaIsUsed = ref<boolean>()

const formSchema = z.object({
  captcha: SCHEMA_CAPTCHA,
  userEmailAddress: SCHEMA_EMAIL_ADDRESS_REQUIRED,
  userName: SCHEMA_USER_NAME_REQUIRED,
})

const { $csrfFetch } = useNuxtApp()
const form = useForm({
  defaultValues: {
    captcha: '',
    userEmailAddress: prefill.userEmailAddress,
    userName: prefill.userName,
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    isSubmitting.value = true

    try {
      await $csrfFetch('/api/service/zammad/early-bird', {
        body: value,
        headers: {
          ...(value.captcha ? { [TURNSTILE_HEADER_KEY]: value.captcha } : {}),
        },
        method: isLeaving ? 'DELETE' : 'POST',
      })
      // the team learns of the change first, so a failing ticket leaves the membership as it was
      const accountId = store.signedInAccountId
      if (!accountId) throw new Error(t('globalErrorNoData'))

      const result = isLeaving
        ? getResultData(
            await deleteAchievementMutation.executeMutation({
              input: { accountId, achievement: 'early_bird' },
            }),
          )
        : getResultData(
            await createAchievementMutation.executeMutation({
              input: { achievement: { accountId, achievement: 'early_bird' } },
            }),
          )
      if (!result) throw new Error(t('globalErrorNoData'))

      form.reset(value)
      emit('success')
    } catch (error) {
      modelError.value = error as Error
    } finally {
      isSubmitting.value = false
      captchaIsUsed.value = true
    }
  },
  onSubmitInvalid: focusFieldInvalid,
})

useFormLeaveConfirmation(form)

// template
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  userEmailAddress: E-Mail-Adresse
  userName: Name
en:
  userEmailAddress: Email address
  userName: Name
</i18n>
