<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>{{ title }}</LayoutTopBar>
    <LayoutPage>
      <div class="flex flex-col gap-4">
        <section v-if="store.signedInUsername" class="flex flex-col gap-4">
          <span class="text-headline">{{ t('account') }}</span>
          <div class="flex flex-col">
            <AppMenuItem
              :title="t('editProfile')"
              :to="
                localePath({
                  name: 'account-edit-username',
                  params: { username: store.signedInUsername },
                })
              "
              tone="info"
            >
              <AppIconEdit />
            </AppMenuItem>
            <AppMenuItem
              :title="t('language')"
              :to="
                localePath({
                  name: 'session-edit-language',
                })
              "
              tone="warning"
            >
              <AppIconLanguage />
            </AppMenuItem>
            <AppFeature feature="notifications">
              <AppMenuItem
                v-if="isNotificationSupported || isIosBrowserNotInstalled"
                :aria-label="`${t('notifications')} ${notificationStateLabel}`"
                :title="t('notifications')"
                tone="info"
                @click="onNotificationClick"
              >
                <AppIconBellAlert />
                <template #suffix>
                  <span class="text-body-small text-fg-2">
                    {{ notificationStateLabel }}
                  </span>
                </template>
              </AppMenuItem>
            </AppFeature>
            <AppMenuItem
              :title="t('recommendationPreferences')"
              :to="localePath({ name: 'preference-create' })"
              tone="success"
            >
              <AppIconNetworkIntelligence />
            </AppMenuItem>
            <AppMenuItem
              :title="t('accountBlock')"
              :to="
                localePath({
                  name: 'account-view-username-block',
                  params: { username: store.signedInUsername },
                })
              "
              tone="danger"
            >
              <AppIconNoSymbol />
            </AppMenuItem>
            <AppMenuItem
              :title="t('earlyBirdStart')"
              :to="localePath({ name: 'early-bird-create' })"
              tone="success"
            >
              <AppIconEarlyBird />
            </AppMenuItem>
          </div>
        </section>
        <section class="flex flex-col gap-4">
          <AppSeparator v-if="store.signedInUsername" />
          <span class="text-headline">{{ t('display') }}</span>
          <div class="flex flex-col">
            <AppMenuItem
              :title="t('colorScheme')"
              :to="
                localePath({
                  name: 'session-edit-color-scheme',
                })
              "
              tone="info"
            >
              <AppIconSun />
            </AppMenuItem>
            <AppMenuItem
              v-if="!store.signedInUsername"
              :title="t('language')"
              :to="
                localePath({
                  name: 'session-edit-language',
                })
              "
              tone="warning"
            >
              <AppIconLanguage />
            </AppMenuItem>
          </div>
        </section>
        <section class="flex flex-col gap-4">
          <AppSeparator />
          <span class="text-headline" @click="onDevelopmentModeTrigger">
            {{ t('support') }}
          </span>
          <div class="flex flex-col">
            <AppMenuItem
              v-if="isDevelopmentModeActive"
              :title="t('developerInformation')"
              :to="
                localePath({
                  name: 'session-view',
                })
              "
              tone="success"
            >
              <AppIconWrench />
            </AppMenuItem>
            <AppMenuItem
              :title="t('featureSuggestion')"
              :to="
                localePath({
                  name: 'support-idea',
                })
              "
              tone="success"
            >
              <AppIconIdea />
            </AppMenuItem>
            <AppMenuItem
              :title="t('bugReport')"
              :to="
                localePath({
                  name: 'support-issue',
                })
              "
              tone="danger"
            >
              <AppIconBug />
            </AppMenuItem>
            <AppMenuItem
              :title="t('contact')"
              :to="
                localePath({
                  name: 'support-contact',
                })
              "
              tone="warning"
            >
              <AppIconMail />
            </AppMenuItem>
            <AppMenuItem
              :title="t('report')"
              :to="
                localePath({
                  name: 'support-report',
                })
              "
              tone="danger"
            >
              <AppIconReport />
            </AppMenuItem>
          </div>
        </section>
        <section class="flex flex-col gap-4">
          <AppSeparator />
          <span class="text-headline">
            {{ t('legal') }}
          </span>
          <div class="flex flex-col">
            <AppMenuItem
              :title="t('legalNotice')"
              :to="localePath('docs-legal-imprint')"
              tone="success"
            >
              <AppIconLegal />
            </AppMenuItem>
            <AppMenuItem
              :title="t('privacy')"
              :to="localePath('docs-legal-privacy')"
              tone="success"
            >
              <AppIconVerifiedUser />
            </AppMenuItem>
            <AppMenuItem
              :title="t('privacySettings')"
              :to="
                localePath({
                  name: 'session-edit-privacy',
                })
              "
              tone="success"
            >
              <AppIconShieldCheck />
            </AppMenuItem>
            <AppMenuItem
              :title="t('terms')"
              :to="localePath('docs-legal-terms')"
              tone="success"
            >
              <AppIconContract />
            </AppMenuItem>
          </div>
        </section>
      </div>
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const store = useStore()
const { isDevelopmentModeActive, onDevelopmentModeTrigger } =
  useDevelopmentModeTrigger()

// notifications
const { isAndroid, isApp } = usePlatform()
const {
  isIosBrowserNotInstalled,
  isSupported: isNotificationSupported,
  notificationStore,
  turnOn: turnOnNotifications,
} = useNotificationPermission()
const notificationStateLabel = computed(() => {
  if (isIosBrowserNotInstalled.value) return t('notificationsOff')

  switch (notificationStore.permissionState) {
    case 'denied':
      return t('notificationsBlocked')
    case 'granted':
      return t('notificationsOn')
    default:
      return t('notificationsOff')
  }
})
// a site can neither revoke its own permission nor ask again once it is denied, so only the system or browser settings change it then
const onNotificationClick = () => {
  if (isIosBrowserNotInstalled.value) {
    toast.info(t('notificationsIos'))
  } else if (
    notificationStore.permissionState !== 'denied' &&
    notificationStore.permissionState !== 'granted'
  ) {
    turnOnNotifications()
  } else if (isAndroid && isApp) {
    openNotificationSettings()
  } else {
    toast.info(t('notificationsBrowserSettings'))
  }
}

// page
const title = t('preferences')
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  account: Konto
  accountBlock: Blockierte Konten
  bugReport: Fehler
  colorScheme: Farbschema
  contact: Kontakt
  developerInformation: Entwicklerinformationen
  display: Anzeige
  earlyBirdStart: Early-Bird-Programm beitreten
  editProfile: Profil bearbeiten
  featureSuggestion: Idee
  language: Sprache
  legal: Rechtliches
  legalNotice: Impressum
  notifications: Benachrichtigungen
  notificationsBlocked: Blockiert
  notificationsBrowserSettings: Benachrichtigungen änderst Du in den Einstellungen Deines Browsers oder Geräts.
  notificationsIos: Auf dem iPhone und iPad funktionieren Benachrichtigungen erst, wenn Du die Seite zum Home-Bildschirm hinzufügst. Tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“.
  notificationsOff: Aus
  notificationsOn: An
  preferences: Einstellungen
  privacy: Datenschutzerklärung
  privacySettings: Datenschutz-Einstellungen
  recommendationPreferences: Empfehlungseinstellungen
  report: Meldung von Inhalten
  support: Hilfe
  terms: Nutzungsbedingungen
en:
  account: Account
  accountBlock: Blocked Users
  bugReport: Issue
  colorScheme: Color scheme
  contact: Contact
  developerInformation: Developer information
  display: Display
  earlyBirdStart: Join the Early Bird program
  editProfile: Edit profile
  featureSuggestion: Idea
  language: Language
  legal: Legal
  legalNotice: Legal Notice
  notifications: Notifications
  notificationsBlocked: Blocked
  notificationsBrowserSettings: You change notifications in your browser or device settings.
  notificationsIos: On iPhone and iPad, notifications only work once you add this site to your Home Screen. Tap "Share", then "Add to Home Screen".
  notificationsOff: 'Off'
  notificationsOn: 'On'
  preferences: Settings
  privacy: Privacy Policy
  privacySettings: Privacy settings
  recommendationPreferences: Recommendation preferences
  report: Content Report
  support: Support
  terms: Terms of Use
</i18n>
