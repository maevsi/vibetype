import { getCookie } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'

export const assertEventIngestConsent = (event: RequestEvent) => {
  if (getCookie(event, EVENT_INGEST_CONSENT_COOKIE_NAME) === 'true') return

  throw createAppError({
    status: 403,
    statusText: 'Reading with OpenAI requires consent.',
  })
}
