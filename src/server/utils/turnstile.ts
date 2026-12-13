import { getRequestHeader } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'

export const turnstileVerify = async (event: RequestEvent) => {
  const turnstileToken = getRequestHeader(
    event,
    TURNSTILE_HEADER_KEY.toLowerCase(),
  )

  if (!turnstileToken) {
    throw createAppError({
      status: 422,
      statusText: 'Turnstile token not provided.',
    })
  }

  if (Array.isArray(turnstileToken)) {
    throw createAppError({
      status: 422,
      statusText: 'Invalid Turnstile token format.',
    })
  }

  const result = await verifyTurnstileToken(turnstileToken)

  if (!result.success) {
    throw createAppError({
      status: 403,
      statusText: `Turnstile verification unsuccessful: ${result['error-codes'].join(', ')}`,
    })
  }
}
