export const useTimeZone = () =>
  useNuxtApp().ssrContext?.event.context.$timeZone ||
  useCookie(TIMEZONE_COOKIE_NAME, {
    httpOnly: false,
    sameSite: COOKIE_SAME_SITE,
    secure: useIsSecure(),
  }).value ||
  (import.meta.client
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : undefined)

export const useNow = () =>
  useState(STATE_KEY_NOW, () =>
    useIsTesting() ? new Date(TESTING_NOW) : new Date(),
  )

// The server may not know the viewer's time zone, so the first render uses the
// one the server rendered with and only switches to the browser's once mounted,
// as output that differs between the two would fail to hydrate
export const useTimeZoneHydrated = () => {
  const timeZoneViewer = useTimeZone()
  const timeZone = useState(STATE_KEY_TIME_ZONE, () => timeZoneViewer || 'UTC')

  onMounted(() => {
    if (timeZoneViewer) timeZone.value = timeZoneViewer
  })

  return timeZone
}
