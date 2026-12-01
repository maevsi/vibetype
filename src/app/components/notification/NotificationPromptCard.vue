<template>
  <AppCard
    v-if="isVisible"
    :aria-labelledby="templateIdTitle"
    class="flex flex-col items-stretch gap-4"
    role="region"
  >
    <div class="flex items-start gap-3">
      <div
        aria-hidden="true"
        class="flex size-12 shrink-0 items-center justify-center rounded-large border border-line bg-surface text-action-primary"
      >
        <AppIconBellAlert class="size-6" />
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <h2 :id="templateIdTitle" class="m-0 text-heading-medium">
          {{ t('title') }}
        </h2>
        <p class="m-0 text-body-small text-fg-2">
          {{ isIosBrowserNotInstalled ? t('textIos') : t('text') }}
        </p>
      </div>
    </div>
    <div :class="isIosBrowserNotInstalled ? 'flex' : 'grid grid-cols-2 gap-2'">
      <AppButton
        :aria-label="t('dismiss')"
        class="data-[variant=secondary]:bg-surface"
        :class="{ 'w-full': isIosBrowserNotInstalled }"
        size="small"
        variant="secondary"
        @click="isDismissed = true"
      >
        {{ t('dismiss') }}
      </AppButton>
      <AppButton
        v-if="!isIosBrowserNotInstalled"
        :aria-label="t('turnOn')"
        size="small"
        @click="turnOn"
      >
        {{ t('turnOn') }}
      </AppButton>
    </div>
  </AppCard>
</template>

<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'

const { t } = useI18n()
const templateIdTitle = useId()
const { isIosBrowserNotInstalled, isPromptRequired, turnOn } =
  useNotificationPermission()

// one dismissal for every place the card shows, as asking again elsewhere would nag; without storage it lasts until reload
const isDismissed = useLocalStorage(
  `${SITE_NAME}-notification-prompt-dismissed`,
  false,
)
// a browser asks only once, so the prompt waits behind the flag until notifications are actually sent; shown outside production like `AppFeature`
const { isFeatureEnabled } = useFeatureFlags()
const isFeatureNotificationsEnabled = isFeatureEnabled('notifications')
const runtimeConfig = useRuntimeConfig()

// `isPromptRequired` is false on the server, so the card renders only after mount
const isVisible = computed(
  () =>
    (isFeatureNotificationsEnabled.value ||
      runtimeConfig.public.vio.environment !== 'production') &&
    isPromptRequired.value &&
    !isDismissed.value,
)
</script>

<i18n lang="yaml">
de:
  dismiss: Jetzt nicht
  text: Aktiviere Benachrichtigungen und verpasse keine passenden Veranstaltungen und neuen Einladungen mehr. Keine Sorge, wir schicken Dir keinen Spam.
  textIos: Auf dem iPhone und iPad funktionieren Benachrichtigungen erst, wenn Du die Seite zum Home-Bildschirm hinzufügst. Tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“.
  title: Bleib auf dem Laufenden
  turnOn: Einschalten
en:
  dismiss: Not now
  text: Turn on notifications to catch top event matches, new invitations, and more. Don't worry, we won't send you spam.
  textIos: On iPhone and iPad, notifications only work once you add this site to your Home Screen. Tap "Share", then "Add to Home Screen".
  title: Stay updated
  turnOn: Turn on
</i18n>
