import { parseCookie, parseSetCookie } from 'cookie-es'

import { SITE_NAME, SITE_URL_TYPED } from './static/index.ts'
import { SERVICES } from './services.ts'
import type { ServiceName } from './services.ts'

// HTTP/2 requests carry `:authority` instead of a `host` header, both of which end up in the request URL
export const getHost = (event: { req: { url: string } }) => {
  const host = URL.parse(event.req.url)?.host

  if (!host) throw new Error('Host header is not given!')

  return host
}

export const getRootHost = (host: string) => {
  const hostParts = host.split('.')
  const hostPartsLast = hostParts[hostParts.length - 1]

  if (hostPartsLast && /^localhost(:[0-9]+)?$/.test(hostPartsLast))
    return hostPartsLast

  if (hostParts.length === 1) return hostParts[0]

  return `${hostParts[hostParts.length - 2]}.${hostPartsLast}`
}

export const getServiceHref = ({
  allowInternal = true,
  host,
  isServer = import.meta.server,
  isTesting,
  name,
  stagingHost,
}: {
  allowInternal?: boolean
  host?: string
  isServer?: boolean
  isTesting?: boolean
  name: ServiceName
  stagingHost?: string
}) => {
  const { hasSubdomain, port } = SERVICES[name]
  const isSelf = name === SITE_NAME
  const nameSubdomainString = isSelf ? '' : `${name.replaceAll('_', '-')}.`

  // `SITE_URL_TYPED` is fixed at build time, so a build served on another port
  // would send the browser's testing requests to the wrong origin
  if (isTesting) {
    return `${SITE_URL_TYPED.protocol}//${nameSubdomainString}${host ?? SITE_URL_TYPED.host}`
  }

  // the app itself always runs locally, even in frontend-only development -
  // only its backend dependencies get proxied to production there - so its
  // own href must never redirect to stagingHost, unlike other services'
  if (stagingHost && !isSelf) {
    return hasSubdomain
      ? `https://${nameSubdomainString}${stagingHost}`
      : `https://${stagingHost}/api/service/${name}`
  }

  if (isServer && allowInternal && !stagingHost) {
    return `http://${name}:${port}`
  }

  if (host) {
    if (!hasSubdomain)
      throw new Error(`Service "${name}" has no public subdomain!`)

    return `https://${nameSubdomainString}${host}`
  }

  throw new Error('Could not get service href!')
}

export const getResponseCookie = ({
  name,
  requestEvent,
}: {
  name: string
  requestEvent?: {
    context: { $setCookies?: string[] }
    res: { headers: Pick<Headers, 'getSetCookie'> }
  }
}) => {
  // if csrf cookie is not available already, it can only be available in a server response, not client side
  if (!requestEvent) {
    throw new Error('Request event is not available.')
  }

  // get csrf cookie value from the response's `set-cookie` header
  const setCookieHeaderArray = [
    ...requestEvent.res.headers.getSetCookie(),
    ...(requestEvent.context.$setCookies ?? []),
  ]
  const cookieMatches = setCookieHeaderArray
    .map((header) => parseSetCookie(header))
    .filter((header) => header && header.name === name)
  return cookieMatches[0]
}

// Cookies set while a page renders, such as a new CSRF cookie or a JWT
// renewed by a server-side request, exist only in the response until the
// browser stores them. A later server-side request of the same render must
// send them in place of the request's own, or it acts with the outdated JWT.
export const getCookieHeaderCurrent = ({
  requestEvent,
}: {
  requestEvent: {
    context: { $setCookies?: string[] }
    req: { headers: Pick<Headers, 'get'> }
    res: { headers: Pick<Headers, 'getSetCookie'> }
  }
}) => {
  const cookies: Record<string, string | undefined> = parseCookie(
    requestEvent.req.headers.get('cookie') ?? '',
    { decode: (value) => value },
  )

  // later headers overwrite earlier ones, as the browser applies them in order
  for (const header of [
    ...requestEvent.res.headers.getSetCookie(),
    ...(requestEvent.context.$setCookies ?? []),
  ]) {
    const cookie = parseSetCookie(header, { decode: false })
    if (!cookie?.name) continue

    const isRemoved =
      cookie.value === '' ||
      cookie.maxAge === 0 ||
      (cookie.expires !== undefined && cookie.expires.getTime() <= Date.now())
    cookies[cookie.name] = isRemoved ? undefined : cookie.value
  }

  const header = Object.entries(cookies)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')
  return header || undefined
}
