import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  const jwtPublicKey = await useJwtPublicKey()

  if (!jwtPublicKey) {
    throw createAppError({
      status: 500,
      statusText: 'The authentication key is not available!',
    })
  }

  event.res.headers.set('content-type', 'text/plain')
  return jwtPublicKey
})
