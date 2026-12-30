import {
  defineEventHandler,
  getRouterParams,
  useRuntimeConfig,
} from 'nuxt/server'
import { $fetch } from 'ofetch'
import { z } from 'zod'

import type { ReccoomEvent } from '~~/shared/utils/reccoom'

const paramsSchema = z.object({
  eventId: z.uuid(),
})

export default defineEventHandler(async (event) => {
  const params = paramsSchema.safeParse(
    getRouterParams(event, { decode: true }),
  )
  if (!params.success)
    throw createAppError({ status: 400, statusText: 'Validation Error' })

  const { eventId } = params.data

  // the testing environment runs without reccoom
  if (useIsTesting({ isCookieEnabled: false })) {
    const groupedEvent = getTestingReccoomEvent(eventId)
    if (!groupedEvent)
      throw createAppError({ status: 404, statusText: 'Not Found' })

    return groupedEvent
  }

  const { getJwtFromCookie } = await useJsonWebToken(event)
  const jwt = getJwtFromCookie()
  const getServiceHref = useGetServiceHref()
  const runtimeConfig = useRuntimeConfig()
  const baseURL = getServiceHref({ name: 'reccoom' })
  const { stagingHost } = runtimeConfig.public.vio

  return await $fetch<ReccoomEvent>(
    `${baseURL}/events/${encodeURIComponent(eventId)}`,
    {
      headers: getReccoomCookieHeader({
        cookieName: stagingHost ? JWT_COOKIE_NAME : 'jwt',
        jwt,
      }),
    },
  )
})
