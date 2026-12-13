import { definePlugin } from 'nitro'
import { useRuntimeConfig } from 'nuxt/server'

// i18n sets `lang` only while rendering a page, which client only routes like the `/offline` shell skip
export default definePlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    if (html.htmlAttrs.some((attributes) => /\blang=/.test(attributes))) return

    html.htmlAttrs.push(
      `lang="${useRuntimeConfig().public.i18n.defaultLocale}"`,
    )
  })
})
