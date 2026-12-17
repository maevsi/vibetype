import { decodeJwt } from 'jose'
import { defineEventHandler, readBody } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import { z } from 'zod'

import { graphql } from '~~/gql/generated'

// the client credentials grant of RFC 6749, section 4.4, which lets an app read the data of the events it is installed on without a person's session
export const jwtCreateAppMutation = graphql(`
  mutation JwtCreateApp($input: JwtCreateAppInput!) {
    jwtCreateApp(input: $input) {
      clientMutationId
      result
    }
  }
`)

const tokenBodySchema = z.object({
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
  grant_type: z.string().optional(),
  scope: z.string().optional(),
})

// RFC 6749, section 2.3.1: both parts are form-urlencoded before they are joined, though many clients skip that
const decodeBasicPart = (part: string) => {
  try {
    return decodeURIComponent(part.replace(/\+/g, ' '))
  } catch {
    return part
  }
}

const getBasicCredentials = (authorization: string | null) => {
  const encoded = /^Basic\s+(\S+)$/i.exec(authorization ?? '')?.[1]

  if (!encoded) return undefined

  const decoded = Buffer.from(encoded, 'base64').toString('utf8')
  const separatorIndex = decoded.indexOf(':')

  if (separatorIndex === -1) return undefined

  return {
    clientId: decodeBasicPart(decoded.slice(0, separatorIndex)),
    clientSecret: decodeBasicPart(decoded.slice(separatorIndex + 1)),
  }
}

// RFC 6749, section 5.2
const answerError = ({
  description,
  error,
  event,
  isBasic = false,
  status,
}: {
  description: string
  error: string
  event: RequestEvent
  isBasic?: boolean
  status: number
}) => {
  event.res.status = status

  // an invalid client that authenticated through the header has to be told which scheme to use
  if (status === 401 && isBasic) {
    event.res.headers.set('WWW-Authenticate', 'Basic realm="oauth"')
  }

  return { error, error_description: description }
}

export default defineEventHandler(async (event) => {
  // RFC 6749, section 5.1
  event.res.headers.set('Cache-Control', 'no-store')
  event.res.headers.set('Pragma', 'no-cache')

  let rawBody: unknown

  try {
    rawBody = (await readBody(event)) ?? {}
  } catch {
    return answerError({
      description: 'The request body could not be parsed.',
      error: 'invalid_request',
      event,
      status: 400,
    })
  }

  const body = tokenBodySchema.safeParse(rawBody)

  if (!body.success) {
    return answerError({
      description: 'The request parameters are malformed or repeated.',
      error: 'invalid_request',
      event,
      status: 400,
    })
  }

  const basicCredentials = getBasicCredentials(
    event.req.headers.get('authorization'),
  )

  // RFC 6749, section 2.3: a client uses one authentication method per request
  if (
    basicCredentials &&
    (body.data.client_id !== undefined || body.data.client_secret !== undefined)
  ) {
    return answerError({
      description:
        'Use either the Authorization header or the request body to authenticate, not both.',
      error: 'invalid_request',
      event,
      status: 400,
    })
  }

  if (!body.data.grant_type) {
    return answerError({
      description: 'The grant_type parameter is missing.',
      error: 'invalid_request',
      event,
      status: 400,
    })
  }

  if (body.data.grant_type !== 'client_credentials') {
    return answerError({
      description: 'Only the client_credentials grant is supported.',
      error: 'unsupported_grant_type',
      event,
      status: 400,
    })
  }

  // access depends on the installations of the app, which a scope could only narrow further
  if (body.data.scope) {
    return answerError({
      description: 'Scopes are not supported.',
      error: 'invalid_scope',
      event,
      status: 400,
    })
  }

  const isBasic = Boolean(basicCredentials)
  const clientId = basicCredentials?.clientId ?? body.data.client_id
  const clientSecret = basicCredentials?.clientSecret ?? body.data.client_secret

  // an id that is no uuid refers to no app, so the database has nothing to look up
  if (!clientId || !clientSecret || !z.uuid().safeParse(clientId).success) {
    return answerError({
      description: 'Client authentication failed.',
      error: 'invalid_client',
      event,
      isBasic,
      status: 401,
    })
  }

  // not through `urqlMutate`, which would forward the caller's cookie and so run the exchange as a signed-in account
  const result = await event.context.$urql.value
    .mutation(jwtCreateAppMutation, {
      input: { clientId, clientSecret },
    })
    .toPromise()

  const errorCodes = result.error?.graphQLErrors.map(getGraphQLErrorCode)

  if (errorCodes?.includes('VTRLE')) {
    return answerError({
      description: 'Too many failed attempts, try again later.',
      error: 'temporarily_unavailable',
      event,
      status: 429,
    })
  }

  if (result.error) {
    return answerError({
      description: 'The token could not be issued.',
      error: 'server_error',
      event,
      status: 503,
    })
  }

  // `jwt_create_app` returns null for an unknown app and a wrong secret alike
  const accessToken = result.data?.jwtCreateApp?.result

  if (!accessToken) {
    return answerError({
      description: 'Client authentication failed.',
      error: 'invalid_client',
      event,
      isBasic,
      status: 401,
    })
  }

  const { exp } = decodeJwt(accessToken)

  if (!exp) {
    return answerError({
      description: 'The token could not be issued.',
      error: 'server_error',
      event,
      status: 503,
    })
  }

  return {
    access_token: accessToken,
    expires_in: Math.max(0, exp - Math.floor(Date.now() / 1000)),
    token_type: 'Bearer',
  }
})
