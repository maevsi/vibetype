<template>
  <form
    class="flex w-full max-w-md flex-col self-center px-3 pt-6 lg:px-6"
    @submit.prevent="handleSubmit"
  >
    <form.Field v-slot="{ field }" name="emailAddress">
      <AppInput
        :aria-invalid="!!emailError"
        :aria-label="t('emailAddress')"
        :model-value="field.state.value"
        :placeholder="t('emailAddress')"
        type="email"
        @blur="handleEmailBlur(field)"
        @update:model-value="handleEmailInput(field, $event)"
      >
        <template #prefix>
          <IHeroiconsEnvelope />
        </template>
      </AppInput>
      <p v-if="emailError" class="mt-1 text-caption text-error">
        {{ emailError }}
      </p>
    </form.Field>
    <FormFieldCaptcha v-model:captcha-is-used="captchaIsUsed" :form />
    <AppButton
      :aria-label="t('send')"
      class="mt-4 w-full"
      :loading="api.isFetching"
      type="submit"
    >
      {{ t('send') }}
    </AppButton>
    <p class="mt-6 text-center text-body text-fg-2">
      {{ t('rememberPassword') }}
      <NuxtLinkLocale
        class="font-semibold text-link underline"
        to="session-create"
      >
        {{ t('signIn') }}
      </NuxtLinkLocale>
    </p>
  </form>
</template>

<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useMutation } from '@urql/vue'
import { z } from 'zod'

import { graphql } from '~~/gql/generated'

const emit = defineEmits<{
  success: [emailAddress: string]
}>()

const modelError = defineModel<Error>('error')

const { locale, t } = useI18n()

// api data
const passwordResetRequestMutation = useMutation(
  graphql(`
    mutation AccountPasswordResetRequest(
      $input: AccountPasswordResetRequestInput!
    ) {
      accountPasswordResetRequest(input: $input) {
        clientMutationId
      }
    }
  `),
)
const api = await useApiData([passwordResetRequestMutation])
useApiErrorModel({
  errorModel: modelError,
  errors: () => api.value.errors,
  postgresErrorMap: {
    postgresVTRLE: t('postgresVTRLE'),
  },
})

// validation
const emailTouched = ref(false)
const emailError = ref('')

const validateEmail = (value: string) => {
  if (!value) {
    emailError.value = t('validationEmailRequired')
    return false
  }
  const result = SCHEMA_EMAIL_ADDRESS_REQUIRED.safeParse(value)
  if (!result.success) {
    emailError.value = t('validationEmailInvalid')
    return false
  }
  emailError.value = ''
  return true
}

const handleEmailBlur = (field: {
  handleBlur: () => void
  state: { value: string }
}) => {
  field.handleBlur()
  emailTouched.value = true
  validateEmail(field.state.value)
}

const handleEmailInput = (
  field: { handleChange: (value: string) => void },
  value: string,
) => {
  field.handleChange(value)
  if (emailTouched.value) validateEmail(value)
}

// form
const { csrf } = useCsrf()
const captchaIsUsed = ref<boolean>()

const formSchema = z.object({
  captcha: SCHEMA_CAPTCHA,
  emailAddress: SCHEMA_EMAIL_ADDRESS_REQUIRED,
})

const form = useForm({
  defaultValues: {
    captcha: '',
    emailAddress: '',
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    const result = await passwordResetRequestMutation.executeMutation(
      {
        input: {
          emailAddress: value.emailAddress,
          language: locale.value,
          timeZone: useTimeZone(),
        },
      },
      {
        // Replaces the client's fetch options, so the CSRF header has to be repeated.
        fetchOptions: {
          headers: {
            [CSRF_HEADER_NAME]: csrf,
            ...(value.captcha && { [TURNSTILE_HEADER_KEY]: value.captcha }),
          },
        },
      },
    )

    captchaIsUsed.value = true

    if (!getResultData(result)) return

    emit('success', value.emailAddress)
  },
  onSubmitInvalid: focusFieldInvalid,
})

const handleSubmit = () => {
  emailTouched.value = true
  const emailValue = form.getFieldValue('emailAddress')
  const isValid = validateEmail(emailValue)
  if (!isValid) return
  form.handleSubmit()
}
</script>

<i18n lang="yaml">
de:
  emailAddress: E-Mail-Adresse
  postgresVTRLE: Für diese E-Mail-Adresse wurden gerade schon mehrere Links angefordert. Warte eine Viertelstunde und versuche es dann nochmal.
  rememberPassword: 'Erinnerst Du Dich an Dein Passwort? '
  send: Link zum Zurücksetzen senden
  signIn: Anmelden
  validationEmailInvalid: Ungültige E-Mail-Adresse
  validationEmailRequired: E-Mail-Adresse erforderlich
en:
  emailAddress: Email address
  postgresVTRLE: Several links were requested for this email address just now. Wait a quarter of an hour, then try again.
  rememberPassword: 'Remember your password? '
  send: Send reset link
  signIn: Sign in
  validationEmailInvalid: Invalid email address
  validationEmailRequired: Email address is required
</i18n>
