import { defineEventHandler, getRequestHeader } from 'nuxt/server'
import { getProxyRequestHeaders } from 'nitro/h3'
import type { H3Event } from 'nitro/h3'
import { $fetch } from 'ofetch'

export default defineEventHandler(async (event) => {
  const { getJwtFromCookie } = await useJsonWebToken(event)

  const baseURL = useServiceHrefPostgraphile()
  const jwt = getJwtFromCookie()
  // A token handed over in the request wins over the cookie, as a server side
  // request made right after a token change still carries the previous cookie
  const authorization =
    getRequestHeader(event, 'authorization') ??
    (jwt ? `Bearer ${jwt}` : undefined)
  const body = (await event.req.text()) || undefined

  // Errors PostGraphile answers with a status of their own, such as rejected text, carry their GraphQL errors in the body, which a thrown fetch error would replace with a generic one
  const graphql = await $fetch('/graphql', {
    baseURL,
    body,
    // forwards the request's headers, as Nitro v2's `event.$fetch` did
    headers: {
      ...getProxyRequestHeaders(event as H3Event, {
        filterHeaders: ['content-length'],
      }),
      ...(authorization ? { authorization } : {}),
    },
    ignoreResponseError: true,
    method: 'POST',
    onResponse: ({ response }) => {
      event.res.status = response.status
    },
  })

  // nitro's router answers a handler result of `undefined` with 204, which the client takes for a response without data
  if (graphql === undefined) {
    throw createAppError({
      status: 502,
      statusText: 'PostGraphile answered without a body.',
    })
  }

  return graphql
})
