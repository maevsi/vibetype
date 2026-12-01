const TRUSTED_WEB_ACTIVITY_PACKAGE_NAME = 'si.maev.twa'

// Chrome only launches browsable activities from `intent:` URIs, so the app's `NotificationSettingsActivity` forwards to the system settings; app versions without it land on the store page to update.
export const openNotificationSettings = () => {
  const fallbackUrl = `https://play.google.com/store/apps/details?id=${TRUSTED_WEB_ACTIVITY_PACKAGE_NAME}`
  window.location.href = `intent://notification-settings#Intent;scheme=vibetype;package=${TRUSTED_WEB_ACTIVITY_PACKAGE_NAME};S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
}

// Decides whether to ask for notifications.
export const useNotificationPermission = () => {
  const { isApp } = usePlatform()
  const notificationStore = useNotificationStore()

  // Client-only facts, resolved after mount to keep hydration stable.
  const isClient = ref(false)
  const isIosBrowserNotInstalled = ref(false)

  onMounted(() => {
    isClient.value = true

    // Web push on iOS and iPadOS works only for sites added to the home screen (iOS 16.4+), never in a Safari tab. The native app brings its own push bridge.
    isIosBrowserNotInstalled.value =
      !isApp &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
      !window.matchMedia('(display-mode: standalone)').matches &&
      !('standalone' in navigator && navigator.standalone)
  })

  const isSupported = computed(
    () => isClient.value && (hasPushCapability || 'Notification' in window),
  )
  const isPromptRequired = computed(
    () =>
      isClient.value &&
      (isIosBrowserNotInstalled.value ||
        (isSupported.value && notificationStore.permissionState === 'prompt')),
  )

  // The permission prompt must open inside a click, as browsers ignore it otherwise. Device registration follows from the permission change in `app.vue`.
  const turnOn = () => requestNotificationPermission(notificationStore)

  return {
    isIosBrowserNotInstalled,
    isPromptRequired,
    isSupported,
    notificationStore,
    turnOn,
  }
}
