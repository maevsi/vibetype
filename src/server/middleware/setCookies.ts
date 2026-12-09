import { defineEventHandler } from 'nuxt/server'

// Nuxt renders a page with a new event that shares this event's context but not its response headers, so cookies set before rendering, like nuxt-csurf's csrf cookie, would be invisible to server-side requests made while rendering // TODO: remove once the render event sees them (https://github.com/nuxt/nuxt/issues/37469)
export default defineEventHandler((event) => {
  event.context.$setCookies = event.res.headers.getSetCookie()
})
