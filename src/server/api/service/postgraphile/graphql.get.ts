import { defineEventHandler, getQuery, getRequestHeader } from 'nuxt/server'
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
  const query = getQuery(event)

  const variables = // TODO: remove if Postgraphile supports GET
    typeof query.variables === 'string'
      ? (() => {
          try {
            return JSON.parse(query.variables)
          } catch (error) {
            throw createAppError({
              status: 400,
              message: 'Bad Request',
              data: {
                message: `Invalid JSON in query.variables: ${error instanceof Error ? error.message : String(error)}`,
              },
            })
          }
        })()
      : query.variables

  const graphql = await $fetch('/graphql', {
    baseURL,
    body: {
      query: query.query,
      operationName: query.operationName,
      variables,
    }, // TODO: remove if Postgraphile supports GET
    // forwards the request's headers, as Nitro v2's `event.$fetch` did
    headers: {
      ...getProxyRequestHeaders(event as H3Event, {
        filterHeaders: ['content-length'],
      }),
      ...(authorization ? { authorization } : {}),
    },
    method: 'POST', // TODO: 'GET' if Postgraphile supports GET
    // query, // TODO: reenable if Postgraphile supports GET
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
