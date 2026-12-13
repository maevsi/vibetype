import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  const { getJwtFromCookie, verifyJwt } = await useJsonWebToken(event)
  const jwt = getJwtFromCookie()

  const jwtPayload = await verifyJwt<Jwt>(jwt)
  return {
    jwtPayload,
  }
})
