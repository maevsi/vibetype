import { defineEventHandler } from 'nuxt/server'
import { z } from 'zod'

import { graphql } from '~~/gql/generated'
import type { JwtCreateMutation } from '~~/gql/generated/graphql'

const jwtPostBodySchema = z.object({
  password: z.string(),
  username: z.string(),
})

export const jwtCreateMutation = graphql(`
  mutation JwtCreate($input: JwtCreateInput!) {
    jwtCreate(input: $input) {
      clientMutationId
      result
    }
  }
`)

export default defineEventHandler(async (event) => {
  const body = await getBodySafe({ event, schema: jwtPostBodySchema })

  const mutationJwtCreate = await urqlMutate({
    event,
    urql: {
      mutation: jwtCreateMutation,
      variables: {
        input: { password: body.password, username: body.username },
      },
    },
  })

  // the GraphQL server answers a missing or failed captcha with these statuses, which must not reach the client as wrong credentials
  const captchaStatus = mutationJwtCreate.error?.response?.status
  if (captchaStatus === 401 || captchaStatus === 422) {
    throw createAppError({
      data: { errcode: 'captcha' },
      status: 422,
      statusText: 'Captcha verification unsuccessful.',
    })
  }

  const errcodes =
    mutationJwtCreate.error?.graphQLErrors.map(getGraphQLErrorCode)

  if (errcodes?.includes('VTRLE')) {
    throw createAppError({
      data: { errcode: 'VTRLE' },
      status: 429,
      statusText: 'Too many attempts.',
    })
  }

  if (errcodes?.includes('VTAEV')) {
    throw createAppError({
      data: { errcode: 'VTAEV' },
      status: 403,
      statusText: 'Email address not verified.',
    })
  }

  // `jwt_create` returns null for an unknown account and a wrong password alike
  if (!mutationJwtCreate.error && !mutationJwtCreate.data?.jwtCreate?.result) {
    throw createAppError({
      status: 401,
      statusText: 'Invalid credentials.',
    })
  }

  const jwt = getJwtFromResult<
    JwtCreateMutation,
    (typeof mutationJwtCreate)['operation']['variables']
  >({
    context: 'JWT creation',
    createAppError,
    extract: (data: JwtCreateMutation) => data.jwtCreate?.result,
    result: mutationJwtCreate,
  })

  const { setJwtCookie, verifyJwt } = await useJsonWebToken(event)
  const jwtPayload = await verifyJwt<Jwt>(jwt)
  setJwtCookie({
    value: jwt,
    expires: jwtPayload?.exp ? jwtPayload.exp * 1000 : 0,
  })
  return {
    jwtPayload,
  }
})
