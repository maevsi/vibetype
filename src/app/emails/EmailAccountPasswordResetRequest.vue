<script setup lang="ts">
import { getEmailDateTimeFormatter } from '#shared/utils/dateTime'
import AppButton from './components/base/AppButton.vue'
import AppLink from './components/base/AppLink.vue'
import AppText from './components/base/AppText.vue'
import AppFooter from './components/AppFooter.vue'
import Email from './components/Email.vue'

const {
  emailAddress,
  locale,
  passwordResetVerificationLink,
  timeZone = undefined,
  username,
  validUntil,
} = defineProps<{
  emailAddress: string
  locale: AppLocale
  passwordResetVerificationLink: string
  timeZone?: string
  username: string
  validUntil: string
}>()

const dateTimeFormatter = getEmailDateTimeFormatter(locale, timeZone)
const locales = {
  de: {
    button: 'Passwort zurücksetzen',
    header: 'Setz Dein Passwort zurück',
    ignore:
      'Du warst das nicht? Dann ignoriere diese E-Mail: Dein Passwort bleibt, wie es ist. Wenn Du glaubst, dass sich jemand anderes anmelden will, schreib uns an',
    request: ['Wir haben eine Anfrage für Dein Konto', ' erhalten.'],
    title: 'Passwort zurücksetzen',
    validUntil: (validUntil: string) =>
      `Dieser Link ist bis zum ${dateTimeFormatter.format(new Date(validUntil))} gültig.`,
  },
  en: {
    button: 'Reset password',
    header: 'Reset your password',
    ignore:
      'Didn’t ask for this? Ignore this email: your password stays as it is. If you think someone else is trying to sign in, write to us at',
    request: ['We got a request for your account', '.'],
    title: 'Reset password',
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
            {{ t.header }}
          </AppText>
          <AppText variant="lead">
            {{ t.request[0] }}
            <span class="text" style="color: #000; font-weight: 600">
              <!-- eslint-disable-next-line @intlify/vue-i18n/no-raw-text -->
              {{ `@${username}` }}</span
            >{{ t.request[1] }}
          </AppText>
          <AppText style="margin-top: 24px">
            <AppButton :href="passwordResetVerificationLink">
              {{ t.button }}
            </AppButton>
          </AppText>
          <AppText style="margin-top: 16px" variant="note">
            {{ t.validUntil(validUntil) }}
          </AppText>
          <AppText variant="note">
            {{ t.ignore }}
            <AppLink href="mailto:contact+password-reset@maev.si">
              <!-- eslint-disable-next-line @intlify/vue-i18n/no-raw-text -->
              {{ 'contact+password-reset@maev.si' }}
            </AppLink>
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <AppFooter :email-address :locale />
  </Email>
</template>
