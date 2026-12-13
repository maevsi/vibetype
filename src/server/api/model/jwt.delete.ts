import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  const { setJwtCookie } = await useJsonWebToken(event)

  setJwtCookie({ expires: 0 })
})
