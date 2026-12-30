import { GTAG_COOKIE_ID } from '~~/node/static'

export const useAppGtag = () => {
  if (import.meta.server) return

  const runtimeConfig = useRuntimeConfig()

  if (!runtimeConfig.public.vio.isInProduction) return

  const gtagId = runtimeConfig.public.gtag.id

  if (!gtagId) return

  const cookieControl = useCookieControl()
  const isConsented = computed(() =>
    Boolean(cookieControl.cookiesEnabledIds.value?.includes(GTAG_COOKIE_ID)),
  )

  const { consent } = useScriptGoogleAnalytics({
    id: gtagId,
    defaultConsent: {
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      ad_storage: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 500,
    },
    onBeforeGtagStart: (gtag) => {
      gtag('set', {
        allow_ad_personalization_signals: false,
        allow_google_signals: false,
        cookie_flags: 'samesite=strict;secure',
      })
    },
    scriptOptions: {
      trigger: useScriptTriggerConsent({ consent: isConsented }),
    },
  })

  watch(
    isConsented,
    (isGranted) => {
      consent?.update({ analytics_storage: isGranted ? 'granted' : 'denied' })
      window[`ga-disable-${gtagId}`] = !isGranted
    },
    { immediate: true },
  )
}

/**
 * Google Analytics' own outbound click measurement ignores links whose default action is prevented, as the ones confirmed in `AppExternalLinkDrawer` are.
 * The event carries the same name and parameters, so both kinds of clicks end up in one report.
 */
export const useOutboundClickTracking = () => {
  const isConsented = useIsCookieConsented(GTAG_COOKIE_ID)

  return (url: string) => {
    // events queued before consent would be sent once it is given
    if (!isConsented.value) return

    window.gtag?.('event', 'click', {
      link_domain: new URL(url).hostname,
      link_url: url,
      outbound: true,
    })
  }
}
