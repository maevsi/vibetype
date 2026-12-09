import { defineEventHandler, getCookie, getRequestURL } from 'nuxt/server'
import { decodeJwt } from 'jose'

import { I18N_COOKIE_NAME } from '~~/node/static'

// the i18n module picks the root's language from the stored language before
// the app renders, so a session whose stored language differs from its
// account's, e.g. after a change on another device, would open the root in the
// old one; the token is read without verification, as a forged claim only
// selects the language for its own sender
export default defineEventHandler((event) => {
  if (getRequestURL(event).pathname !== '/') return

  const jwt = getCookie(event, JWT_COOKIE_NAME)

  if (!jwt) return

  let language: unknown

  try {
    language = decodeJwt(jwt).language
  } catch {
    return
  }

  const { data: locale } = LocaleSchema.safeParse(language)

  if (!locale || getCookie(event, I18N_COOKIE_NAME) === locale) return

  event.req.headers.set(
    'cookie',
    [
      ...(event.req.headers.get('cookie') ?? '')
        .split(/;\s*/)
        .filter((cookie) => !cookie.startsWith(`${I18N_COOKIE_NAME}=`)),
      `${I18N_COOKIE_NAME}=${locale}`,
    ].join('; '),
  )
})
