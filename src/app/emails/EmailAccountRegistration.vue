<script setup lang="ts">
import { getEmailDateTimeFormatter } from '#shared/utils/dateTime'
import AppButton from './components/base/AppButton.vue'
import AppText from './components/base/AppText.vue'
import AppFooter from './components/AppFooter.vue'
import Email from './components/Email.vue'

const {
  emailAddress,
  emailAddressVerificationLink,
  locale,
  timeZone = undefined,
  username,
  validUntil,
} = defineProps<{
  emailAddress: string
  emailAddressVerificationLink: string
  locale: AppLocale
  timeZone?: string
  username: string
  validUntil: string
}>()

const dateTimeFormatter = getEmailDateTimeFormatter(locale, timeZone)
const locales = {
  de: {
    button: 'E-Mail-Adresse bestätigen',
    header: (username: string) => `Willkommen, ${username}!`,
    ignore:
      'Du hast Dich nicht registriert? Dann ignoriere diese E-Mail, und es entsteht kein Konto.',
    paragraph: 'Bestätige Deine E-Mail-Adresse. Dann ist Dein Konto fertig.',
    title: 'Willkommen',
    validUntil: (validUntil: string) =>
      `Dieser Link ist bis zum ${dateTimeFormatter.format(new Date(validUntil))} gültig.`,
  },
  en: {
    button: 'Confirm your email',
    header: (username: string) => `Welcome, ${username}!`,
    ignore: 'Didn’t sign up? Ignore this email and no account is created.',
    paragraph: 'Confirm your email. Then your account is ready.',
    title: 'Welcome',
    validUntil: (validUntil: string) =>
      `This link is valid until ${dateTimeFormatter.format(new Date(validUntil))}.`,
  },
}
const t = locales[locale]
</script>

<template>
  <Email :locale :title="t.title">
    <ESection>
      <ERow>
        <EColumn>
          <AppText variant="title">
            {{ t.header(username) }}
          </AppText>
          <AppText variant="lead">
            {{ t.paragraph }}
          </AppText>
          <AppText style="margin-top: 24px">
            <AppButton :href="emailAddressVerificationLink">
              {{ t.button }}
            </AppButton>
          </AppText>
          <AppText style="margin-top: 16px" variant="note">
            {{ t.validUntil(validUntil) }}
          </AppText>
          <AppText variant="note">
            {{ t.ignore }}
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <AppFooter :email-address :locale />
  </Email>
</template>
