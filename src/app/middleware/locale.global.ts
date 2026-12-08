// a history entry keeps the locale it was visited in, so going back after a
// language change would show the previous language and, as the module stores
// the locale a route names, make it the stored one again; an in-app
// navigation therefore only changes the locale to the stored one, which the
// language switcher, the sign-in and `detectLanguageFromQuery` set before
// navigating, while a load keeps the locale its url names
export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.server || !from.matched.length) return

  const { $i18n } = useNuxtApp()
  const getRouteBaseName = useRouteBaseName()
  const localePath = useLocalePath()

  const name = getRouteBaseName(to)

  if (!name) return

  const localize = (locale: LOCALE_CODES) =>
    localePath(
      { hash: to.hash, name, params: to.params, query: to.query },
      locale,
    )
  const locale = $i18n.locale.value as LOCALE_CODES
  const targetLocale = $i18n.localeCodes.value.find(
    (code) => localize(code as LOCALE_CODES) === to.fullPath,
  )

  if (
    !targetLocale ||
    targetLocale === locale ||
    targetLocale === $i18n.getLocaleCookie()
  )
    return

  return navigateTo(localize(locale), { replace: true })
})
