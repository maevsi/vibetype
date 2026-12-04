<template>
  <div class="flex flex-col gap-4">
    <AppRadioGroup
      :aria-label="t('title')"
      :default-value="locale"
      :items="languages"
      variant="card"
      @update:model-value="onI18nChange"
    />
    <p v-if="store.signedInUsername" class="text-body-small text-fg-2">
      {{ t('emailNote') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import type { AcceptableValue } from 'reka-ui'

import type { Language } from '~~/gql/generated/graphql'

const { beforeSwitch = undefined } = defineProps<{
  // runs before the switch replaces the current history entry
  beforeSwitch?: () => Promise<void>
}>()

const { t, locale, locales } = useI18n()

// i18n – get
const languageNames: Record<string, string> = {
  de: t('languageDe'),
  en: t('languageEn'),
}
const languages = locales.value
  .map((locale) =>
    locale.name
      ? {
          description: languageNames[locale.code],
          label: locale.name,
          value: locale.code,
        }
      : undefined,
  )
  .filter(isNeitherNullNorUndefined)

// i18n – set
const alertError = useAlertError()
const nuxtApp = useNuxtApp()
const router = useRouter()
const store = useStore()
const switchLocalePath = useSwitchLocalePath()
const onI18nChange = async (value: AcceptableValue) => {
  const language = value as Language
  await beforeSwitch?.()
  // the stored language lets the navigation change the locale (see
  // `middleware/locale.global.ts`), and replacing the entry spares going back
  // a visit to this page in the previous language
  nuxtApp.$i18n.setLocaleCookie(language)
  await router.replace({
    path: switchLocalePath(language),
  })

  try {
    await persistOwnContactLanguage({ language, nuxtApp, store })
  } catch (error) {
    alertError({
      ...(error instanceof Error ? { error } : {}),
      messageI18n: t('errorPersist'),
    })
  }
}
</script>

<i18n lang="yaml">
de:
  emailNote: Wird auch für die E-Mails verwendet, die wir Dir senden.
  errorPersist: Die Sprache konnte nicht in Deinem Konto gespeichert werden und gilt deshalb nur bis zum nächsten Laden der Seite.
  languageDe: Deutsch
  languageEn: Englisch
  title: Sprache
en:
  emailNote: Also used for the emails we send you.
  errorPersist: The language could not be saved to your account and therefore only applies until the page is loaded again.
  languageDe: German
  languageEn: English
  title: Language
</i18n>
