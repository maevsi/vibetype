<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>{{ title }}</LayoutTopBar>
    <LayoutPage>
      <DefineRow v-slot="{ $slots, label, state }">
        <div class="flex min-h-12 items-center justify-between gap-4 py-2">
          <dt class="min-w-0 text-body">{{ label }}</dt>
          <dd
            class="flex shrink-0 items-center gap-2 text-body-small text-fg-2"
          >
            <component :is="$slots.default" v-if="$slots.default" />
            <template v-else>
              <AppIconCheckCircle
                v-if="state === true"
                aria-hidden="true"
                class="size-5 text-link"
              />
              <AppIconXCircle
                v-else-if="state === false"
                aria-hidden="true"
                class="size-5 text-error"
              />
              <AppIconQuestionMarkCircle
                v-else
                aria-hidden="true"
                class="size-5"
              />
              {{
                state === undefined
                  ? t('stateUnknown')
                  : state
                    ? t('stateYes')
                    : t('stateNo')
              }}
            </template>
          </dd>
        </div>
      </DefineRow>
      <div class="flex flex-col gap-4">
        <section
          :aria-labelledby="templateIdSession"
          class="flex flex-col gap-2"
        >
          <h2 :id="templateIdSession" class="text-headline">
            {{ t('session') }}
          </h2>
          <dl class="flex flex-col divide-y divide-line">
            <ReuseRow :label="t('sessionExpiry')">
              <AppTime
                v-if="store.jwtPayload?.exp"
                :datetime="store.jwtPayload.exp * 1000"
                :options="{ weekday: 'short' }"
              />
              <template v-else>{{ t('stateUnknown') }}</template>
            </ReuseRow>
          </dl>
          <div class="flex flex-col gap-2">
            <h3 class="text-body-small text-fg-2">{{ t('codes') }}</h3>
            <ul
              v-if="store.jwtPayload?.guests?.length"
              class="flex flex-col gap-2"
            >
              <li
                v-for="guestId in store.jwtPayload.guests"
                :key="guestId"
                class="flex items-center gap-2 rounded-medium bg-surface-raised py-3 pr-2 pl-4"
              >
                <GuestCode class="min-w-0 flex-1" :guest-id />
                <AppFieldRemove
                  :label="t('codeRemove')"
                  @click="guestCodeRemove(guestId)"
                />
              </li>
            </ul>
            <p v-else class="text-body-small text-fg-2">
              {{ t('codesEnteredNone') }}
            </p>
          </div>
          <AppMenuItem
            :disabled="!store.jwtPayload"
            :title="t('endNow')"
            variant="critical"
            @click="jwtDelete"
          >
            <AppIconOutlineLogout />
          </AppMenuItem>
        </section>
        <section
          :aria-labelledby="templateIdNotification"
          class="flex flex-col gap-2"
        >
          <AppSeparator />
          <h2 :id="templateIdNotification" class="pt-2 text-headline">
            {{ t('notification') }}
          </h2>
          <dl class="flex flex-col divide-y divide-line">
            <ReuseRow :label="t('notificationPermissionState')">
              <AppIconCheckCircle
                v-if="permissionState === 'granted'"
                aria-hidden="true"
                class="size-5 text-link"
              />
              <AppIconXCircle
                v-else-if="permissionState === 'denied'"
                aria-hidden="true"
                class="size-5 text-error"
              />
              <AppIconQuestionMarkCircle
                v-else
                aria-hidden="true"
                :class="['size-5', permissionState === 'prompt' && 'text-info']"
              />
              {{ permissionStateLabel }}
            </ReuseRow>
            <ReuseRow
              :label="t('supportPermissions')"
              :state="isNavigatorHavingPermissions"
            />
            <ReuseRow
              :label="t('supportServiceWorkers')"
              :state="isNavigatorHavingServiceWorker"
            />
            <ReuseRow
              :label="t('supportNotification')"
              :state="isWindowHavingNotification"
            />
            <ReuseRow
              v-if="isIos"
              :label="t('supportIosPush')"
              :state="isIosHavingPushCapability"
            />
          </dl>
          <div class="flex flex-col">
            <AppMenuItem
              :disabled="!isNotificationPermissionRequestPossible"
              :title="t('notificationPermit')"
              tone="success"
              @click="requestNotificationPermission(notificationStore)"
            >
              <AppIconShieldCheck />
            </AppMenuItem>
            <AppMenuItem
              v-if="isAndroid"
              :title="t('notificationAppSettings')"
              tone="info"
              @click="openNotificationSettings"
            >
              <AppIconSettings />
            </AppMenuItem>
            <AppMenuItem
              :title="t('notificationSend')"
              tone="warning"
              @click="sendNotification"
            >
              <AppIconBellAlert />
            </AppMenuItem>
            <AppMenuItem
              :loading="isFcmTokenLoading"
              :title="t('showFcmToken')"
              tone="info"
              @click="showFcmToken"
            >
              <AppIconClipboard />
            </AppMenuItem>
          </div>
        </section>
        <section
          :aria-labelledby="templateIdFeatureFlags"
          class="flex flex-col gap-2"
        >
          <AppSeparator />
          <h2 :id="templateIdFeatureFlags" class="pt-2 text-headline">
            {{ t('featureFlags') }}
          </h2>
          <ul class="flex flex-col divide-y divide-line">
            <li
              v-for="feature in FEATURE_FLAGS"
              :key="feature"
              class="flex min-h-16 items-center gap-4 py-2"
            >
              <div class="flex min-w-0 flex-1 flex-col gap-1">
                <label
                  class="font-mono text-body-small break-all"
                  :for="`${templateIdFeatureFlags}-${feature}`"
                >
                  {{ feature }}
                </label>
                <p
                  :id="`${templateIdFeatureFlags}-${feature}-description`"
                  class="text-body-small text-fg-2"
                >
                  {{ featureFlagDescriptions[feature] }}
                </p>
              </div>
              <Switch
                :id="`${templateIdFeatureFlags}-${feature}`"
                :aria-describedby="`${templateIdFeatureFlags}-${feature}-description`"
                :model-value="isFeatureEnabled(feature).value"
                @update:model-value="toggleFeature(feature)"
              />
            </li>
          </ul>
        </section>
        <section
          :aria-labelledby="templateIdDevice"
          class="flex flex-col gap-2"
        >
          <AppSeparator />
          <h2 :id="templateIdDevice" class="pt-2 text-headline">
            {{ t('device') }}
          </h2>
          <dl class="flex flex-col divide-y divide-line">
            <ReuseRow :label="t('appIs')" :state="!!isApp" />
            <ReuseRow v-if="isApp" :label="t('appPlatform')">
              <span class="font-mono">{{ platform }}</span>
            </ReuseRow>
            <ClientOnly>
              <ReuseRow :label="t('apiClient')" :state="!!$urqlCache" />
              <template #fallback>
                <ReuseRow :label="t('apiClient')" />
              </template>
            </ClientOnly>
            <div class="flex flex-col gap-1 py-2">
              <dt class="text-body">{{ t('userAgentString') }}</dt>
              <dd class="font-mono text-body-small break-all text-fg-2">
                {{ userAgentString }}
              </dd>
            </div>
          </dl>
          <div class="flex flex-col">
            <AppMenuItem
              :title="t('userAgentStringCopy')"
              tone="info"
              @click="copyUserAgentString"
            >
              <AppIconClipboard />
            </AppMenuItem>
            <ClientOnly>
              <AppMenuItem
                :disabled="!$urqlCache"
                :title="t('apiClientCacheClear')"
                tone="danger"
                @click="apiClientCacheClear"
              >
                <AppIconTrash />
              </AppMenuItem>
              <template #fallback>
                <AppMenuItem
                  disabled
                  :title="t('apiClientCacheClear')"
                  tone="danger"
                >
                  <AppIconTrash />
                </AppMenuItem>
              </template>
            </ClientOnly>
          </div>
        </section>
      </div>
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'

defineRouteRules({
  robots: false,
})

const { $csrfFetch, $urqlCache, $urqlReset } = useNuxtApp()
const { t } = useI18n()
const featureFlagDescriptions = computed<Record<FeatureFlag, string>>(() => ({
  'calendar-google': t('featureFlagCalendarGoogle'),
  'developer-tools': t('featureFlagDeveloperTools'),
  friends: t('featureFlagFriends'),
  'guest-selection': t('featureFlagGuestSelection'),
  'location-live': t('featureFlagLocationLive'),
  notifications: t('featureFlagNotifications'),
  participation: t('featureFlagParticipation'),
  'social-login': t('featureFlagSocialLogin'),
}))
const requestEvent = useRequestEvent()
const store = useStore()
const notificationStore = useNotificationStore()
const jwtDelete = useJwtDelete()
const { isAndroid, isApp, isIos, platform } = usePlatform()
const alertError = useAlertError()

// feature flags
const { isFeatureEnabled, toggleFeature } = useFeatureFlags()

// data
const isNavigatorHavingPermissions = ref<boolean>()
const isNavigatorHavingServiceWorker = ref<boolean>()
const isWindowHavingNotification = ref<boolean>()
const isIosHavingPushCapability = ref<boolean>()
const title = t('title')

// methods
const apiClientCacheClear = async () => {
  if (!$urqlCache) {
    alertError(t('apiClientCacheErrorUndefined'))
    return
  }

  // Resetting rebuilds the clients on a fresh in-memory store, whereas clearing the storage alone would leave the running offline exchange serving and re-persisting the entities it still holds.
  toast.promise($urqlReset(), {
    error: () => t('apiClientCacheClearError'),
    success: () => t('apiClientCacheClearSuccess'),
  })
}
const guestCodeRemove = async (guestId: string) => {
  try {
    const { jwtPayload } = await $csrfFetch('/api/model/jwt', {
      body: { removedGuestId: guestId },
      method: 'PUT',
    })
    if (!jwtPayload) throw new Error('JWT update failed: no JWT returned')

    store.jwtSet(jwtPayload)
    // the removed code no longer grants access, so the cache must drop its event
    await $urqlReset()
  } catch (error) {
    alertError({
      error: error instanceof Error ? error : undefined,
      messageI18n: t('codeRemoveError'),
    })
  }
}
const sendNotification = async () => {
  const serviceWorkerRegistration = await navigator.serviceWorker.ready

  serviceWorkerRegistration.showNotification('Hey cutie 👋', {
    body: "It's great to see you!",
    icon: '/assets/static/logos/app_icon.svg',
    tag: 'test',
  })
}
const { copy } = useCopy()
const copyUserAgentString = async () => {
  if (!userAgentString.value) return

  if (await copy(userAgentString.value))
    toast.success(t('userAgentStringCopied'))
}
const isFcmTokenLoading = ref(false)
const showFcmToken = async () => {
  if (!notificationStore.fcmToken) {
    isFcmTokenLoading.value = true

    try {
      await notificationStore.fcmTokenInitialize()
    } finally {
      isFcmTokenLoading.value = false
    }
  }

  toast.info(t('fcmToken'), {
    action: {
      label: t('copy'),
      onClick: () => {
        if (!notificationStore.fcmToken) {
          alertError(t('fcmTokenUndefined'))
          return
        }

        copy(notificationStore.fcmToken)
      },
    },
    description: notificationStore.fcmToken,
  })
}

// computations
const permissionState = computed(() => notificationStore.permissionState)
const permissionStateLabel = computed(() => {
  switch (permissionState.value) {
    case 'denied':
      return t('permissionStateDenied')
    case 'granted':
      return t('permissionStateGranted')
    case 'prompt':
      return t('permissionStatePrompt')
    default:
      return t('stateUnknown')
  }
})
const isNotificationPermissionRequestPossible = computed(
  () =>
    (import.meta.client &&
      isWindowHavingNotification.value &&
      permissionState.value === 'prompt') ||
    isIosHavingPushCapability.value,
)
const userAgentString = computed(() =>
  requestEvent ? requestEvent.headers.get('user-agent') : navigator.userAgent,
)

// lifecycle
onMounted(async () => {
  isNavigatorHavingPermissions.value = 'permissions' in navigator
  isNavigatorHavingServiceWorker.value = 'serviceWorker' in navigator
  isWindowHavingNotification.value = 'Notification' in window
  isIosHavingPushCapability.value = (() => {
    const windowWebkit = window as unknown as {
      webkit?: { messageHandlers?: Record<string, unknown> }
    }
    return (
      windowWebkit.webkit?.messageHandlers?.['push-permission-state'] !==
        undefined &&
      windowWebkit.webkit?.messageHandlers?.['push-permission-request'] !==
        undefined
    )
  })()

  if (!notificationStore.permissionState && isWindowHavingNotification.value) {
    notificationStore.permissionState =
      Notification.permission === 'default' ? 'prompt' : Notification.permission
  }
})

// template
const [DefineRow, ReuseRow] = createReusableTemplate<{
  label: string
  state?: boolean
}>()
const templateIdDevice = useId()
const templateIdFeatureFlags = useId()
const templateIdNotification = useId()
const templateIdSession = useId()

// initialization
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  apiClient: API client
  apiClientCacheClear: Cache leeren
  apiClientCacheClearError: Cache konnte nicht geleert werden
  apiClientCacheClearSuccess: Cache geleert
  apiClientCacheErrorUndefined: Es ist kein API client Cache definiert
  appIs: Läuft als App
  appPlatform: App-Plattform
  codeRemove: Einladungscode aus dieser Sitzung entfernen
  codeRemoveError: Der Einladungscode konnte nicht entfernt werden
  codes: Einladungscodes
  codesEnteredNone: Dieser Sitzung sind keine Einladungscodes zugeordnet.
  copy: Kopieren
  device: Gerät
  endNow: Diese Sitzung beenden
  fcmToken: FCM-Token
  fcmTokenUndefined: Das FCM-Token ist nicht verfügbar
  featureFlagCalendarGoogle: Option „Zu Google Kalender hinzufügen“ auf Einladungen
  featureFlagDeveloperTools: Eintrag zu dieser Seite in den Einstellungen
  featureFlagFriends: Freundschaften und Statistikkarten im Profil, Freundschaft hinzufügen in Profil und Teilnahme
  featureFlagGuestSelection: Mehrfachauswahl und Sammelaktionen in der Gästeliste
  featureFlagLocationLive: Knopf zum Orten auf Karten
  featureFlagNotifications: Benachrichtigungsseite und ihr Knopf im Dashboard
  featureFlagParticipation: Teilnahmekacheln auf Veranstaltungen und Seite mit den eigenen Teilnahmen
  featureFlagSocialLogin: Anmeldung über andere Dienste auf der Startseite
  featureFlags: Feature-Flags
  notification: Benachrichtigungen
  notificationAppSettings: Benachrichtigungseinstellungen öffnen
  notificationPermissionState: Status der Benachrichtigungserlaubnis
  notificationPermit: Benachrichtigungen erlauben
  notificationSend: Test-Benachrichtigung senden
  permissionStateDenied: Abgelehnt
  permissionStateGranted: Erlaubt
  permissionStatePrompt: Noch nicht gefragt
  session: Sitzung
  sessionExpiry: Läuft ab
  showFcmToken: FCM-Token anzeigen
  stateNo: Nein
  stateUnknown: Unbekannt
  stateYes: Ja
  supportIosPush: Push-Brücke der iOS-App
  supportNotification: Benachrichtigungs-API (Notification)
  supportPermissions: Berechtigungs-API (Permissions)
  supportServiceWorkers: Service Worker
  title: Entwicklerinformationen
  userAgentString: User agent string
  userAgentStringCopied: User agent string kopiert
  userAgentStringCopy: User agent string kopieren
en:
  apiClient: API client
  apiClientCacheClear: Clear cache
  apiClientCacheClearError: Cache could not be cleared
  apiClientCacheClearSuccess: Cache cleared
  apiClientCacheErrorUndefined: The API client cache is undefined
  appIs: Running as app
  appPlatform: App platform
  codeRemove: Remove invitation code from this session
  codeRemoveError: The invitation code could not be removed
  codes: Invitation codes
  codesEnteredNone: There are no invitation codes assigned to this session.
  copy: Copy
  device: Device
  endNow: End this session
  fcmToken: FCM token
  fcmTokenUndefined: The FCM token is not available
  featureFlagCalendarGoogle: Add to Google Calendar option on invitations
  featureFlagDeveloperTools: Entry to this page in the settings
  featureFlagFriends: Friends and stat cards on profiles, adding friends on profiles and attendances
  featureFlagGuestSelection: Multi-select and bulk actions in the guest list
  featureFlagLocationLive: Locate button on maps
  featureFlagNotifications: Notifications page and its button on the dashboard
  featureFlagParticipation: Participation tiles on events and the page listing your attendances
  featureFlagSocialLogin: Sign in with other services on the start page
  featureFlags: Feature Flags
  notification: Notifications
  notificationAppSettings: Open notification settings
  notificationPermissionState: Notification permission
  notificationPermit: Allow notifications
  notificationSend: Send test notification
  permissionStateDenied: Denied
  permissionStateGranted: Granted
  permissionStatePrompt: Not asked yet
  session: Session
  sessionExpiry: Expires
  showFcmToken: Show FCM token
  stateNo: No
  stateUnknown: Unknown
  stateYes: Yes
  supportIosPush: iOS app push bridge
  supportNotification: Notification API
  supportPermissions: Permissions API
  supportServiceWorkers: Service workers
  title: Developer information
  userAgentString: User agent string
  userAgentStringCopied: User agent string copied
  userAgentStringCopy: Copy user agent string
</i18n>
